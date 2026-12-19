// 封面上传的客户端处理：
// 1. 限制格式与大小（后端接受 jpg / png / webp，上限 5MB）；
// 2. 过大的图片先在浏览器里等比缩小再上传，避免每次都拖一张几 MB 的原图；
// 3. 上传成功后给封面地址加时间戳，绕过浏览器/静态服务的缓存。

/** 后端接受的最大字节数，与 book-go 的 [covers] MAX_SIZE 保持一致 */
export const COVER_MAX_BYTES = 5 * 1024 * 1024;

/** 压缩前的原图上界，超过这个体积才处理 */
const COMPRESS_THRESHOLD = 512 * 1024;

/** 压缩后的长边像素 */
const COMPRESS_EDGE = 900;

/** 浏览器可直接渲染的格式，其余（如 heic）无法读取 */
const MIME_EXT: Record<string, 'jpg' | 'png' | 'webp'> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** 压缩后的输出编码 */
const MIME_TYPE: Record<'jpg' | 'png' | 'webp', string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** 上传时允许选择的文件（accept 属性） */
export const COVER_ACCEPT = Object.keys(MIME_EXT).join(',');

export const isCoverFile = (file: File) => file.type in MIME_EXT;

export const formatBytes = (bytes: number) => {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

/**
 * 给封面地址加版本参数，确保换图后立即生效。
 * 地址本身就带有唯一文件名（<id>.jpg|png），正常情况下不需要额外处理，
 * 这里只处理覆盖同名文件（例如同一张图重新裁剪）后的缓存。
 */
export const coverSrc = (cover?: string, version?: number) => {
  if (!cover) {
    return '';
  }
  if (!version) {
    return cover;
  }
  return `${cover}${cover.includes('?') ? '&' : '?'}v=${version}`;
};

const loadImage = (file: File): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image decode failed'));
    };
    img.src = url;
  });
};

/**
 * 按需压缩并返回待上传的文件。
 * jpg 重新编码为 jpeg（质量 0.86），png 保持 png 以免透明背景变黑，
 * webp 保持 webp（同样支持透明）；任何一步失败都退回原文件，由后端校验格式与大小。
 */
export const prepareCoverFile = async (file: File): Promise<File> => {
  if (file.size <= COMPRESS_THRESHOLD) {
    return file;
  }

  const ext = MIME_EXT[file.type];
  if (!ext) {
    return file;
  }

  try {
    const img = await loadImage(file);
    const scale = Math.min(1, COMPRESS_EDGE / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return file;
    }

    if (ext === 'jpg') {
      // jpeg 没有透明通道，先铺白底
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, MIME_TYPE[ext], 0.86);
    });

    // 个别浏览器不支持 canvas 编码 webp 时会静默回退 png，
    // 这种结果的扩展名和后端识别出来的格式对不上，直接放弃压缩用原图。
    if (!blob || blob.type !== MIME_TYPE[ext] || blob.size >= file.size) {
      return file;
    }

    const base = file.name.replace(/\.[^.]+$/, '') || 'cover';
    return new File([blob], `${base}.${ext}`, { type: blob.type });
  } catch {
    return file;
  }
};
