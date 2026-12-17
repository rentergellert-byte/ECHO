# ECHO · 静态发布指南

[作品介绍](../README.md) · [本地运行与存档](./DEVELOPMENT.md) · [更新记录](../CHANGELOG.md)

GitHub 保存源码、两种语言的小说、配乐和版本记录，并通过 Issues 接收反馈。Cloudflare Pages 是主阅读站，GitHub Pages 是可选备用站。两者部署同一份静态构建产物，无需账户系统、数据库、域名或站点密钥。

## 一、发布前核对

1. 先取得作者对仓库名、公开范围、下载内容及作品授权的确认。检查代码、历史、提交者公开身份和全部资源。首次公开请在工作目录之外解压已核验的无历史源码包，使用新的空仓库，不要把内部工作仓库及其历史直接推送到公开仓库。不要提交本地备份、存档、预览图、依赖或构建目录。
2. 在源码根目录使用 `.node-version` 指定的 Node.js 和 npm。执行 `npm ci`、`npm run build`、`npm run preview`。在终端给出的地址检查阅读和音乐。另可用 `npm run preview -- --base /ECHO/` 模拟二级路径。将 ECHO 换成最终仓库名。
3. 发布前检查 `dist/`，此目录应只有站点运行文件。全文下载包位于仓库 `downloads/`，无需复制进网站。Vite 的 `base: './'` 使用相对路径，阅读地址采用哈希路由。保留尾部斜线，不需要额外重写规则。请勿通过双击 HTML 文件测试。
4. 经授权后，在 GitHub 创建无初始文件、无默认许可证的仓库。在独立解压目录初始化 Git，检查暂存文件和公开提交邮箱，提交首版并将 `main` 推送到该仓库。开启 Issues。不要把访问令牌写进源码或远程地址。

## 二、主站 · Cloudflare Pages

1. 在 Cloudflare 控制台进入 **Workers & Pages → Create application**，选择 **Pages** 下的 Git 导入。按照[官方 Git 集成说明](https://developers.cloudflare.com/pages/get-started/git-integration/)授权 GitHub，仅选择本项目仓库。新建 Pages 项目，使用作者确认的名称。
2. 按下表配置。使用 Pages 原生依赖安装，保留 `package-lock.json` 和构建所需的开发依赖，勿在安装阶段省略 devDependencies。

| 项目 | 值 |
| --- | --- |
| 生产分支 | `main` |
| 根目录 | 仓库根，留空 |
| 框架预设 | None |
| 构建命令 | `npm run build` |
| 输出目录 | `dist` |
| 构建环境 | v3，优先读取根目录 `.node-version`，当前为 `24.21.0` |
| 环境变量和密钥 | 无必填项。如需显式指定，`NODE_VERSION` 应与版本文件一致 |

3. 在已经获准上线后选择 **Save and Deploy**。检查构建日志中的 Node 版本和生成的主站地址。保持生产分支自动部署，在 **Settings → Builds & deployments → Branch control** 将预览分支设置为 **None**，避免其他分支自动产生预览。公开仓库中的任何分支都不适合放草稿。
4. 后续合并到 `main` 时由 [GitHub 集成](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)触发构建。无需另建 Cloudflare Actions 工作流、API 令牌或 Workers 服务。

更多信息见 [构建配置](https://developers.cloudflare.com/pages/configuration/build-configuration/)、[构建环境](https://developers.cloudflare.com/pages/configuration/build-image/)和[分支管理](https://developers.cloudflare.com/pages/configuration/branch-build-controls/)。

## 三、备用站 · GitHub Pages

默认关闭。只使用主站时可直接跳过。

1. 在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。确认 Actions 可用，允许 `github-pages` 环境从 `main` 部署。
2. 进入 **Settings → Secrets and variables → Actions → Variables**，新建仓库变量 `ENABLE_GITHUB_PAGES`，值为 `true`。
3. 在 **Actions → Optional GitHub Pages mirror → Run workflow** 选择 `main`，或等待下一次推送到 `main`。仓库内的[工作流](../.github/workflows/github-pages.yml)执行 `npm ci` 和 `npm run build`，仅发布 `dist/`。构建作业只读，部署作业使用 Pages 和 OIDC 权限。
4. 以任务输出的实际 Pages 地址为准，测试项目子路径与阅读页刷新。删除变量可停止后续发布，已上线站点需在 Pages 设置中单独取消发布。详见 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

## 四、上线核验与后续维护

- 主站和备用站分别用新浏览器档案验证星图、章节切换、翻页、语言、音频与刷新。检查控制台和网络面板，确保脚本、Markdown 分块、图像和 MP3 正常返回。至少在一台 Android 手机和一台 iPhone 上测试点按启播、横竖屏、导出和选择文件。
- 两站不同源，浏览器不会自动共享进度。在原站「章节索引 → 记忆管理」导出 JSON，在新站导入并确认。清除浏览器数据前请备份。同源不同路径共用浏览器存储，请勿在同一域名下部署多个需要完全隔离的 ECHO 实例。
- 地址通过验收后，将 README 顶部主站占位文字替换成实际链接。仅在备用站启用并验收后补充备用链接。核对下载包、作者声明、配乐目录和 Issues。按作者确认的公开版本创建 `v1.0.0` 标签及 Release，可附上两份原始定稿包和校验值。发布说明以 CHANGELOG 为准，请避免剧情提示。
- 新版本合并前重新执行安装、构建及存档兼容测试。保持已有域名和存档键稳定。若发布后发现问题，回退引入问题的提交并重新构建两个已启用站点，保留读者数据。
- 更新资源时核对平台限制。[Cloudflare Pages 免费版](https://developers.cloudflare.com/pages/platform/limits/)最多 20,000 个文件，单个文件不超过 25 MiB。[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)发布站点不超过 1 GB，月流量软限制为 100 GB。[GitHub 普通 Git 文件](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)上限为 100 MiB。大体积的非运行必需资源优先放 Releases，网页运行所需文件仍须满足两个平台的限制。
