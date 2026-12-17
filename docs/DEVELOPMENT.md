# 《回声》本地阅读与开发指南 · Local Reading & Development

[返回作品介绍 · Back to ECHO](../README.md)

<a name="start-reading"></a>

## 开始阅读 · Start Reading

**[打开本地《回声》 · Open ECHO locally](http://127.0.0.1:4177/)**

如果本地网站已启动，点击上方链接，选择第一颗亮星。首次使用请先按下方的[中文步骤](#local-zh)启动网站。

If the site is already running on your computer, open the link above and select the first bright star. For your first visit, follow the steps below.

## Read locally

With Node.js and npm installed, open a terminal in the project directory. Run `npm ci` once, then `npm run dev`. Keep the terminal open, visit [ECHO](http://127.0.0.1:4177/) in your browser and choose **EN** in the upper right.

Select the first bright star to begin. Use the arrow keys, the page buttons, or a horizontal swipe to turn pages. Your browser saves your place and unlocked chapters for both languages. Return using the same browser, address and port to continue reading.

## 项目简介

《回声》是用 TypeScript、Three.js、GLSL、Web Audio 和 Vite 构建的互动科幻小说。美术、正文和配乐均随项目保存在本地。

<a name="local-zh"></a>

## 本地运行

安装 Node.js 和 npm 后，在项目根目录打开终端。首次运行先执行 `npm ci`，再执行 `npm run dev`。保持终端开启，在浏览器中打开[《回声》](http://127.0.0.1:4177/)。右上角可以切换语言、章节标签与动态效果。

点击第一颗亮星，用「下一页」、键盘方向键或左右滑动翻页。正文根据屏幕、字体和行距自动分页。读到最后一页后返回星图，下一章的星星会亮起，已读章节可以重读。章节索引用「上次阅读」标出最近打开的章节，点进去会回到保存的段落和字符位置。同一浏览器中合用设备的人可在「章节索引 → 切换读者」建立各自的本地档案。

## 记忆管理 · Memory Archive

在星图或阅读页中打开「章节索引 → 记忆管理」。阅读位置、完成记录和偏好只保存在浏览器中。章节索引中的「继续阅读」可返回上次阅读的篇目。第一次访问默认按浏览器语言选择中英文。每个本地档案可以分别设置语言、音乐、音量、动态和标签。

- 导出记忆会下载当前读者的 JSON 文件，文件不包含读者名字或小说正文。
- 更换浏览器、设备、端口或网址前请先导出。在新站点导入时，选择文件并确认覆盖。若目标档案有要保留的进度，请先导出它，或先建立新档案。
- 重启轮回需要两次确认，仅清除当前读者的阅读进度，保留偏好和其他档案。
- 浏览器禁用存储时可以在当前页面继续阅读。退出隐私窗口、清空站点数据前务必导出备份。

Choose **Chapters → Memory Archive** on the map or in the reader. Export the current profile before switching sites, browsers or devices. Importing replaces that profile’s progress and preferences after confirmation. Reset requires two confirmations and keeps preferences. In private browsing or when storage is unavailable, export a copy before closing the tab.

### 存档兼容性

延续 `echo:reader:v1:` 命名空间和旧版进度键。版本 1 的 JSON 格式以稳定文件标识映射不同语言。现有进度包含段落和段内位置，可按屏幕重排。记录的页码只作参考。不同语言按段落及段内比例定位，少数段落可能存在偏差。原有读者首次切换时继承先前的偏好。新档案继承创建时的偏好，之后独立保存。

## 维护与核验

Node.js 版本见 `.node-version`。在工程根目录运行 `npm ci` 和 `npm run build`。生产版输出到 `dist/`。可在已安装依赖的电脑上运行 `npm run preview`，按终端指示打开本地预览。静态模块及音频需要 HTTP 服务，不依赖外网或数据库。

`content/zh/` 和 `content/en/` 分别存放两种语言的定稿。`content/chapters.json` 中的文件标识、标题和简介由导入器维护。以下只读命令核对两个下载包与站内文本，移除 `--check` 会重新导入，请仅在更新经作者确认的版本时操作。

```sh
python scripts/import-texts.py downloads/ECHO-zh-v5.2.zip downloads/ECHO-en-v5.2.1.zip --check
```

运行开发服务后，执行 `node scripts/check-bilingual.mjs` 和 `node scripts/check-memory.mjs` 检查排版及存档。测试需要 Chromium 系浏览器，可通过环境变量 `ECHO_CHROME` 指定浏览器程序，`ECHO_URL` 指定含末尾斜线的本地测试地址。请使用测试档案。

[部署指南 · Deployment](./DEPLOYMENT.md) · [配乐说明 · Soundtrack](../AUDIO_README.md) · [返回作品介绍](../README.md)
