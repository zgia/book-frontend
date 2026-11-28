# Library

> 一个简单的图书管理系统
1. 阅读某一章节时时，支持简单的手势，比如左右滑动、双击页面两侧进行前后翻页。
2. 可阅读某一卷的所有章节
3. 可下载为文本文件
4. 可根据书名、作者、内容等关键字搜索
5. 支持使用快捷键打开搜索对话框（meta+K）和新建图书对话框（meta+B）
6. 在简体中文、繁体中文和英文切换
7. 支持深色模式（默认为浅色）
8. 响应式布局，支持移动端设备

> TODOLIST
1. 阅读时，添加书签


## 预览
``申明：以下图书信息仅供本代码演示用，作者的数据库中并没有保存这些图书。``

[<img src="books.png" style="height:100px">](./books.png)
[<img src="book-index.png" style="height:100px">](./book-index.png)
[<img src="book-chapter.png" style="height:100px">](./book-chapter.png)

## 接口

[zgia/book-go](https://github.com/zgia/book-go.git)

## 命令行

```bash
npm install
npm run dev
npm run build
```

### 详细步骤

```bash
git clone https://github.com/zgia/book-frontend.git
cd book-frontend
npm install
npm run dev
```

### 自动加载组件
```javascript
  AutoImport({
    resolvers: [
      ElementPlusResolver(),
      // others...
    ],
    imports: [
      'vue',
      'vue-router',
      'pinia'
    ],
    dts: 'src/auto-imports.d.ts',
  }),
```

配置 `eslint.config.mjs` 内的 `globals`，避免错误提示


### 自定义图标，自动加载图标

See `vite.config.ts` 内的 `unplugin-icons`配置.

### 自定义主题

See `src/styles/element/index.scss`.

参考 https://github.com/element-plus/element-plus-vite-starter
## 封面与本地图片

- 图片放在 `public/images/`，例如 `public/images/covers/book/583.webp`、`public/images/covers/volume/28/48.jpg`，数据库里的 `cover` 字段保存 `/images/...` 路径。
- 开发时如果封面不在当前仓库的 `public` 下，在 `.env.development` 里设置 `VITE_COVERS_DIR=/path/to/public/images`，dev server 会把 `/images/**` 映射过去。
- 缺失的图片现在会返回 404（而不是回退到 `index.html`），书封会自动落到页面内置的书脊卡，不再出现破图。
