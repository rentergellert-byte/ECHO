# ECHO · 原声音乐 / Soundtrack

由 Suno 与 GPT 协助创作和制作。完整分工及权利声明见[作品介绍](./README.md#zh-credits)与[作者声明](./DISCLAIMER.md)。

## 聆听 · Listening

点亮右上角的星辰音符即可播放或暂停背景音乐。打开「章节索引」调整音量。音乐开关与过渡音效互相独立。浏览器可能需要你先点击或轻触页面。

第一遍阅读时，建议让九首曲子随故事逐渐出现。若希望单独聆听，可以打开[配乐目录](./public/audio/bgm/)。目录中的文件名可能提示后续情节。

Select the star-shaped note in the upper right to play or pause the music. Adjust the volume under Chapters. The nine tracks follow the story. If you prefer to listen separately, the [soundtrack folder](./public/audio/bgm/) contains the MP3 files. Some filenames may hint at later events.

Created with assistance from Suno and GPT. See the [credits](./README.md#en-credits) and [rights statement](./DISCLAIMER.md).

## 维护 · Maintenance

1. 网页使用 48 kHz、192 kbps 的立体声 MP3。仅将允许公开分发的文件放在音乐目录中。音频文件名区分大小写。
2. 使用 [music.ts](./src/audio/music.ts) 映射音乐。多个场景可指向同一文件以保持连续播放。文件名变化时更新映射，重新构建并部署完整的 `dist/`。
3. 两路播放器按需加载并循环播放。换曲时交叉淡化约 1.15 秒。站点以 0.27 为混音基准，各档案保存独立音量。过渡音效由 [Web Audio](./src/audio/effects.ts) 合成。
4. 启动开发服务后执行 `node scripts/check-audio.mjs`，检查音频输出、循环、切歌、静音、触控和加载失败时的行为。

[本地阅读与开发指南 · Local reading and development](./docs/DEVELOPMENT.md)
