import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import ElementPlus from 'unplugin-element-plus/vite';
import Components from 'unplugin-vue-components/vite';
import AutoImport from 'unplugin-auto-import/vite';
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers';
import Icons from 'unplugin-icons/vite';
import IconsResolver from 'unplugin-icons/resolver';

import Unocss from 'unocss/vite';
import {
  presetAttributify,
  presetIcons,
  presetWind3,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss';

const pathSrc = path.resolve(__dirname, 'src');

const imageMimes: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
};

// 缺失的封面不要落回 index.html（浏览器会把 HTML 当图片解码失败），
// 直接 404，让组件里的封面兜底生效。
const coversPlugin = (coversDir: string) => ({
  name: 'book-covers',
  apply: 'serve' as const,
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const raw = (req.url || '').split('?')[0];
      let decoded = raw;
      try {
        decoded = decodeURIComponent(raw);
      } catch {
        res.statusCode = 400;
        res.end('Bad image path');
        return;
      }

      // 本机图片根目录包含原图，静态服务只允许访问公开图片。
      if (/(?:^|[/\\])images[/\\](?:private[/\\]|.*[/\\]orig[/\\])/i.test(decoded)) {
        res.statusCode = 404;
        res.end('Image not found');
        return;
      }
      if (!raw.startsWith('/images/')) {
        return next();
      }
      if (coversDir) {
        const filePath = path.resolve(coversDir, decoded.replace(/^\/images\//, ''));
        const inside = filePath === coversDir || filePath.startsWith(coversDir + path.sep);
        const relative = path.relative(coversDir, filePath).split(path.sep).join('/');
        const isPublic =
          /^covers\/(?:book\/\d+\.(?:jpg|png|webp)|volume\/\d+\/(?:\d+\.(?:jpg|png|webp)|\d+\/illustrations\/[\w-]+\.webp))$/.test(
            relative,
          );
        if (inside && isPublic && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const ext = path.extname(filePath).toLowerCase();
          res.setHeader('Content-Type', imageMimes[ext] || 'application/octet-stream');
          fs.createReadStream(filePath).pipe(res);
          return;
        }
      }

      // 注意：decoded 以 / 开头，直接传给 path.resolve 会被当成绝对路径而丢弃 public 前缀，
      // 必须先去掉前导斜杠再解析。
      const publicDir = path.resolve(__dirname, 'public');
      const pubPath = path.resolve(publicDir, decoded.replace(/^\/+/, ''));
      if (
        pubPath.startsWith(publicDir + path.sep) &&
        fs.existsSync(pubPath) &&
        fs.statSync(pubPath).isFile()
      ) {
        return next();
      }

      res.statusCode = 404;
      res.end('Image not found');
    });
  },
});

// https://cn.vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // 按当前 mode 加载 .env 系列文件（只暴露带 VITE_ 前缀的变量）
  const env = loadEnv(mode, process.cwd());

  // 开发期可选的额外图片目录：把 /images/** 映射到该目录（目录下应有 covers/...）。
  // 例如 VITE_COVERS_DIR=/Volumes/backup/library/public/images
  // 优先取 .env 中的配置，其次取命令行显式传入的环境变量。
  const rawCoversDir = env.VITE_COVERS_DIR || process.env.VITE_COVERS_DIR || '';
  const coversDir = rawCoversDir ? path.resolve(rawCoversDir) : '';

  return {
    base: env.VITE_PUBLIC_PATH,
    resolve: {
      alias: {
        '~/': `${pathSrc}/`,
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: "@use '~/styles/element/index.scss' as *;",
        },
      },
    },
    // 不手动分包：组件库由 unplugin-element-plus 按需引入，
    // 交给 Rollup 自动切分，避免把整个 Element Plus 提前塞进首屏。
    plugins: [
      coversPlugin(coversDir),
      Icons({
        compiler: 'vue3',
        // 所需图标集合已在 devDependencies 中安装，禁用联网自动安装，
        // 避免 CI/离线环境构建时意外尝试下载依赖。
        autoInstall: false,
      }),
      vue({
        template: {
          compilerOptions: {
            // 自定义HTML语义
            isCustomElement: (tag) => tag === 'xxsmall',
          },
        },
      }),
      ElementPlus({
        useSource: true,
        defaultLocale: 'zh-cn',
      }),
      Components({
        // allow auto load markdown components under `./src/components/`
        extensions: ['vue', 'md'],
        // allow auto import and register components used in markdown
        include: [/\.vue$/, /\.vue\?vue/, /\.md$/],
        resolvers: [
          ElementPlusResolver({
            importStyle: 'sass',
          }),
          IconsResolver({
            // 自动加载图标：通过 i-collection-icon 方式直接加载到 <el-icon> 组件
            // 如果是动态加载：比如显示dropdown中，需要使用import...的方式
            enabledCollections: ['tabler'],
          }),
        ],
        dts: 'src/components.d.ts',
      }),
      AutoImport({
        resolvers: [
          ElementPlusResolver(),
          IconsResolver({
            // 自动加载图标的前缀
            prefix: 'i',
          }),
        ],
        imports: ['vue', 'vue-router', 'pinia'],
        dts: 'src/auto-imports.d.ts',
      }),
      // https://github.com/antfu/unocss
      Unocss({
        presets: [
          presetWind3(),
          presetAttributify(),
          presetIcons({
            scale: 1.2,
            warn: true,
          }),
        ],
        transformers: [transformerDirectives(), transformerVariantGroup()],
      }),
    ],
    server: {
      port: env.VITE_DEV_PORT ? Number(env.VITE_DEV_PORT) : undefined,
      cors: {
        origin: '*',
        credentials: true,
      },
      host: true,
      open: true,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:6767',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  };
});
