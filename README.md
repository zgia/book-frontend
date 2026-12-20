# zGia! Book Library · 前端

图书/小说管理系统的 Web 前端，基于 Vue 3 + Vite 构建，配合 [book-go](https://github.com/zgia/book-go.git) 提供的 RESTful API 使用。

## 功能

- 图书列表、详情、分类与作者管理
- 章节阅读：左右滑动、双击页面两侧翻页、`←` `→` 翻章、回车回目录，支持按卷连续阅读
- 书名 / 作者 / 正文关键词搜索，快捷键 `Meta+K` 打开搜索框、`Meta+B` 新建图书
- 图书导出为纯文本下载
- 简体中文、繁体中文、英文三语切换
- 浅色 / 深色模式（默认浅色），响应式布局，适配移动端
- 封面图支持本地目录映射，缺失时回退到内置书脊卡片

## 总结本章

在章节阅读页，点击标题旁的「总结本章」，或滚动后点击右下角的星光图标。可以直接发送默认问题，也可以修改后按 `⌘ + Enter` 或 `Ctrl + Enter` 发送。助手会自动读取本章，逐步显示回答。点击「停止生成」或关闭抽屉可以中止请求。

每次发送只使用本章和当前问题。切换章节或刷新页面会清空回答。此功能需要在 book-go 所在机器上运行 Ollama。

使用 `ollama list` 查看本机已安装的对话模型，在后端 `custom/conf/app.ini` 的 `[ollama]` 下设置 `MODELS`，多个名称用英文逗号分隔。重启后端并刷新页面后，助手会默认使用第一项。配置多个模型时，可在发送按钮旁切换，当前选择在本次页面会话中跨章节保留。

## 技术栈

| 组件 | 说明 |
| --- | --- |
| [Vue 3](https://vuejs.org/) | 组合式 API + `<script setup>` |
| [Vite 6](https://vite.dev/) | 构建与开发服务器 |
| [Vue Router](https://router.vuejs.org/) | 路由与权限守卫 |
| [Pinia](https://pinia.vuejs.org/) | 状态管理 |
| [Element Plus](https://element-plus.org/) | UI 组件库 |
| [vue-i18n](https://vue-i18n.intlify.dev/) | 国际化 |
| [UnoCSS](https://unocss.dev/) | 原子化样式 |
| [unplugin-icons](https://github.com/unplugin/unplugin-icons) | 按需图标组件 |
| [axios](https://axios-http.com/) | HTTP 请求封装 |

## 目录结构

```
src/
  components/     页面与通用组件（book、author、layouts、preference、ui、user）
  composables/    组合式函数（深色模式等）
  http/           axios 封装与 API 定义
  locales/        i18n 文案（zh-cn、zh-tw、en-us）
  models/         接口数据类型
  routers/        路由表与守卫
  stores/         Pinia store（user、options、locale）
  styles/         全局样式与 Element Plus 主题变量
  utils/          工具函数（手势、请求头等）
vite.config.ts    构建配置、开发代理、封面目录映射
nginx_book.conf   生产部署参考配置
```

## 快速开始

### 环境要求

- Node.js `v22.20`（由 `.nvmrc` 指定）
- pnpm `12.26.0`（由 `package.json` 的 `packageManager` 指定）
- 可访问的 book-go API 服务（默认 `http://127.0.0.1:6767`）

### 安装与启动

```bash
nvm use
pnpm --version
```

如需安装指定版本，执行 `npm install --global pnpm@12.26.0`。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

### 常用脚本

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 启动开发服务器 |
| `pnpm build` | 生产构建，输出到 `dist/` |
| `pnpm preview` | 预览构建产物 |
| `pnpm generate` | 使用 vite-ssg 生成静态页面 |
| `pnpm typecheck` | `vue-tsc` 类型检查 |
| `pnpm lint` | ESLint 检查并自动修复 |
| `pnpm prettier` | Prettier 格式化 |

### 详细步骤

```bash
git clone https://github.com/zgia/book-frontend.git
cd book-frontend
nvm use
pnpm install --frozen-lockfile
pnpm dev
```

## 环境变量

变量定义在 `.env`、`.env.development`、`.env.production` 中，命名必须以 `VITE_` 开头。

| 变量 | 说明 |
| --- | --- |
| `VITE_API_URL` | API 基础路径。开发环境走 Vite 代理时可写 `/api`；跨域部署时填写完整地址 |
| `VITE_PUBLIC_PATH` | 构建产物的部署路径，例如部署到 `https://example.com/library/` 时填 `/library/` |
| `VITE_PAGE_SIZE` | 列表默认每页条数 |
| `VITE_COPYRIGHT` | 页面底部版权文案 |
| `VITE_COVERS_DIR` | 可选，开发期把 `/images/**` 映射到本机的封面目录 |

开发服务器会把 `/api` 代理到 book-go；生产环境由 Nginx 转发（见 `nginx_book.conf`）。

## 构建与部署

```bash
pnpm build
```

把 `dist/` 部署到静态服务器，并将 `/api/` 反向代理到 book-go：

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:6767/;
    proxy_set_header Host $http_host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

完整示例（含 gzip、history 路由回退与图片目录）见 [`nginx_book.conf`](./nginx_book.conf)。

> `/images/` 必须指向 `public/`（而不是 `dist/`）：封面由后台在线上传，
> 直接写进 `public/images/covers/`，`dist/` 每次构建都会重建，放在里面的图片会丢。

## 自定义开发

### 自动加载组件

`vite.config.ts` 中通过 `unplugin-vue-components` 与 `unplugin-auto-import` 自动注册 Element Plus 组件和 Vue / Vue Router / Pinia 的 API，无需手动 import。类型声明 `auto-imports.d.ts`、`components.d.ts` 由插件生成。

同时需要配置 `eslint.config.mjs` 内的 `globals`，避免未导入变量被 ESLint 误报。

### 图标

图标通过 `unplugin-icons` 按需加载，可在组件中直接使用 `i-xxx` 类名或 `<i-xxx />` 组件，配置见 `vite.config.ts`。

### 主题

Element Plus 主题变量在 `src/styles/element/index.scss` 中覆盖，可参考 [element-plus-vite-starter](https://github.com/element-plus/element-plus-vite-starter)。

## 封面与本地图片

- 图片放在 `public/images/`，例如 `public/images/covers/book/583.webp`、`public/images/covers/volume/28/48.jpg`，数据库里的 `cover` 字段保存 `/images/...` 路径。
- 封面可以在界面里上传：编辑图书（`EditBookDialog`）与编辑卷（`EditVolumeDialog`）中都有封面区，
  上传到 `book/<图书ID>.jpg|png|webp` 与 `volume/<图书ID>/<卷ID>.jpg|png|webp`，后端接口见 book-go 的 `/book/:id/cover`。
  接受 JPG / PNG / WebP，超过 512KB 的图片会在浏览器里先等比缩小再上传；新建的图书/卷需先保存才能上传封面。
- 开发时如果封面不在当前仓库的 `public` 下，在 `.env.development` 里设置 `VITE_COVERS_DIR=/path/to/public/images`，dev server 会把 `/images/**` 映射过去。
- 缺失的图片返回 404（而不是回退到 `index.html`），书封会自动落到页面内置的书脊卡，不会出现破图。

### 批量导入卷封面和插图

在前端目录运行脚本，默认使用 `http://127.0.0.1:8069/api`，也可通过 `BOOK_API` 指定后端地址。设置环境变量 `BOOK_TOKEN`，或设置 `BOOK_USERNAME` 和 `BOOK_PASSWORD`。导入账号需要图书编辑权限。

```bash
# 将图书 ID 和图片根目录换成实际值。先核对卷名和数量，再加 --apply 写入。
node scripts/import-volume-images.mjs 45 ~/Downloads/xy
node scripts/import-volume-images.mjs 45 ~/Downloads/xy --apply
```

- 数字目录按图书目录页的卷顺序匹配，`01/item/image/` 对应第一卷，`10/item/image/` 对应第十卷。编号须从 1 连续到总卷数，允许前导零。
- 每卷须有一张名为 `cover` 的图片，支持 JPG、JPEG、PNG 和 WebP。脚本先上传封面图，再按文件名自然顺序上传其他图片，最后将封面图设为卷封面。
- 脚本按原图内容在每卷内去重，保留已有插图。中断后可重新运行，已经写入的图片不会重复上传。更换封面后旧图仍在插图列表中。

## 继续阅读

阅读单章或整卷时，系统会按账号和图书自动保存最后读到的段落。使用同一个账号登录后，可在手机或电脑的图书目录点击「继续阅读」，回到上次的段落。

## 手动书签

阅读单章时，把鼠标移到段落上即可显示书签图标。触屏设备上轻点段落可显示图标。点击图标会直接保存该段，图书目录的「书签」列表会显示章节名和段落开头，可以跳回原段落或删除书签。

书签和续读位置按账号同步。更新后，在原先使用的浏览器里打开图书即可导入原有记录。如果该书已有服务器续读位置，以服务器记录为准。
