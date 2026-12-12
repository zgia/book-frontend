/// <reference types="vite/client" />
/// <reference types="unplugin-icons/types/vue" />

// 项目自定义的环境变量（见 .env 系列文件），统一在此声明以启用类型检查
interface ImportMetaEnv {
  /** 打包路径，例如部署在 https://zgia.net/library/ 下时填 /library/ */
  readonly VITE_PUBLIC_PATH: string;
  /** API 接口路径 */
  readonly VITE_API_URL: string;
  /** 开发服务器端口 */
  readonly VITE_DEV_PORT?: string;
  /** 版权信息 */
  readonly VITE_COPYRIGHT: string;
  /** 页面列表默认行数 */
  readonly VITE_PAGE_SIZE: string;
  /** 开发期额外的封面图片目录（仅 vite.config.ts 使用） */
  readonly VITE_COVERS_DIR?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.vue' {
  import { DefineComponent } from 'vue';
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  const component: DefineComponent<{}, {}, any>;
  export default component;
}

declare module 'sprintf-js';
declare module 'md5';
declare module 'ua-parser-js';
