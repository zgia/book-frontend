import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const api = (process.env.BOOK_API || 'http://127.0.0.1:8069/api').replace(/\/+$/, '');
const digest = (data) => createHash('sha256').update(data).digest('hex');

async function request(path, token, body) {
  const response = await fetch(api + path, {
    method: body ? 'POST' : 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body,
    redirect: 'error',
    signal: AbortSignal.timeout(60000),
  });
  if (response.ok && path.endsWith('/origin')) return response.bytes();
  const result = await response.json();
  if (!response.ok || result.code !== 0)
    throw new Error(`${path} ${response.status} ${result.msg}`);
  return result.data;
}

async function login() {
  const { BOOK_TOKEN, BOOK_USERNAME, BOOK_PASSWORD } = process.env;
  if (BOOK_TOKEN) return BOOK_TOKEN;
  if (!BOOK_USERNAME || !BOOK_PASSWORD) {
    throw new Error('请设置 BOOK_TOKEN 或 BOOK_USERNAME 和 BOOK_PASSWORD');
  }
  const form = new URLSearchParams({
    username: BOOK_USERNAME,
    password: createHash('md5').update(BOOK_PASSWORD).digest('hex'),
  });
  return (await request('/auth/login', null, form)).token;
}

async function readVolumes(root, volumes) {
  const dirs = (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => Number(a) - Number(b));
  if (!dirs.length || dirs.length !== volumes.length || dirs.some((d, i) => Number(d) !== i + 1)) {
    throw new Error(
      `需要从 1 开始连续编号的 ${volumes.length} 个目录，实际找到 [${dirs.join(', ')}]`,
    );
  }

  const sources = [];
  for (const [index, dir] of dirs.entries()) {
    const volume = volumes[index];
    if (!(volume.id > 0)) throw new Error(`${dir} 没有对应的已保存卷`);
    const folder = join(root, dir, 'item', 'image');
    const names = (await readdir(folder, { withFileTypes: true }))
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name);
    const images = names.filter((name) => /\.(jpe?g|png|webp)$/i.test(name));
    const covers = images.filter((name) => /^cover\.(jpe?g|png|webp)$/i.test(name));
    if (covers.length !== 1)
      throw new Error(`${folder} 需要且只能有一张 cover.jpg、jpeg、png 或 webp`);
    const others = images.filter((name) => name !== covers[0]);
    others.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    const files = [];
    for (const name of [...covers, ...others]) {
      const path = join(folder, name);
      const data = await readFile(path);
      if (!data.length) throw new Error(`${path} 是空文件`);
      files.push({ name, path, hash: digest(data) });
    }
    sources.push({ dir, volume, files });
  }
  return sources;
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { apply: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
  });
  const [bookId, root] = positionals;
  const usage = 'node scripts/import-volume-images.mjs <图书ID> <根目录> [--apply]（默认仅预览）';
  if (values.help) return console.log(usage);
  if (positionals.length !== 2 || !/^[1-9]\d*$/.test(bookId)) throw new Error(usage);

  const token = await login();
  const { book, volumes } = await request(`/book/${bookId}/chapters`, token);
  if (String(book.id) !== bookId) throw new Error('接口返回的图书 ID 不匹配');
  const sources = await readVolumes(root, volumes);
  console.log(`${values.apply ? '导入' : '预览'}《${book.title}》共 ${volumes.length} 卷`);
  let uploads = 0;
  let covers = 0;
  for (const { dir, volume, files } of sources) {
    const path = `/book/${bookId}/volume/${volume.id}/illustrations`;
    const existing = new Map();
    for (const item of volume.illustrations ?? []) {
      const hash = digest(await request(`${path}/${item.id}/origin`, token));
      if (item.is_cover || !existing.has(hash)) existing.set(hash, item);
    }

    // 封面也是插画，始终排在源文件首位。逐张上传，失败后可按原图内容续传。
    const missing = new Map(files.filter((f) => !existing.has(f.hash)).map((f) => [f.hash, f]));
    const changeCover = !existing.get(files[0].hash)?.is_cover;
    uploads += missing.size;
    if (changeCover) covers++;
    console.log(
      `${dir} → ${volume.title} (ID ${volume.id})，上传 ${missing.size} 张，${changeCover ? '设置' : '保留'}封面`,
    );
    if (!values.apply) continue;

    for (const file of missing.values()) {
      const data = await readFile(file.path);
      if (digest(data) !== file.hash) throw new Error(`${file.path} 在导入期间发生变化`);
      const form = new FormData();
      form.append('files', new Blob([data]), file.name);
      const { items, failed } = await request(path, token, form);
      if (failed.length || items.length !== 1) {
        throw new Error(`${file.path} 上传失败 ${failed[0]?.reason ?? ''}`);
      }
      existing.set(file.hash, items[0]);
    }
    if (changeCover) {
      const cover = existing.get(files[0].hash);
      await request(`${path}/${cover.id}/cover`, token, new URLSearchParams());
    }
  }
  console.log(
    `${values.apply ? '已' : '预计'}上传 ${uploads} 张（含封面），设置 ${covers} 个卷封面`,
  );
}

main().catch((error) => {
  console.error(error.message, error.cause?.message ?? '');
  process.exitCode = 1;
});
