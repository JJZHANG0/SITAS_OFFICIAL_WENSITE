# SITAS Phase06-colors.1

双主题统一于 2026-11-30 完成。本地分支为 `phase06/global-color-system`，实现提交为 `9495cfc`。修改前的版本保存在 `backup/before-global-color`（`4db964d`），包含当时的 Basic 和 Pro 文案及标签。

## 预览和截图

- 本机生产构建可预览 Introduce、Features 和 Image Verify。 [Introduce](http://localhost:5187/introduce) · [Features](http://localhost:5187/product) · [Image Verify](http://localhost:5187/verify)
- 双主题截图压缩包包含全站 10 条路由的桌面整页截图、6 个重点页面的手机整页截图以及 Image Verify 结果截图。Features 对应 `features`、`cases` 和 `development`，其余页面对应 `about`、`partnership`、`verify`、`basic` 和 `pro`。 [双主题截图与实测数据](</Users/stella/Desktop/SITAS Phase06 交付/Phase06-双主题截图.zip>)
- 对照图从上至下为 Features、Partnership、Image Verify。左列为浅色，右列为深色。 [浅深色对照](</Users/stella/Desktop/SITAS Phase06 交付/Phase06-浅深色对照.jpg>)

## 修改文件

| 文件 | 改动 |
| --- | --- |
| `src/styles/theme.css` | 全站语义色、导航与页脚背景、分区渐变、状态色、焦点与主题过渡。旧变量通过别名接入。 |
| `src/styles/site-colors.css`、`src/index.css`、`src/main.tsx` | 将导航、卡片、详情页聚光、按钮、表单和工作台接入语义变量，清理旧色声明。 |
| `index.html`、`src/context/SiteContext.tsx` | 从页面首帧读取已保存主题，沿用全局主题状态，并同步浏览器主题色。 |
| `src/components/Header.tsx`、`src/components/Layout.tsx`、`src/components/SiteFooter.tsx`、`src/pages/HomePage.tsx`、`src/pages/AboutPage.tsx` | 衔接全站页脚、优化导航状态，恢复原团队照片的自然色彩。 |
| `src/components/TrustNetwork.tsx`、`src/components/TrustNetwork.css` | 合作生态图的节点、连线、提示框与焦点统一为鼠尾草色系。 |
| `src/pages/VerifyPage.tsx` | 根据原有验证结果提供状态样式标记，和现有文字一起显示对应图标。 |
| `demos/introduce-experience/src/main.tsx`、`demos/introduce-experience/src/style.css` | 预览与正式页共享主题变量，原六阶段色值通过别名保持一致。 |

浅色导航的标签，以及浅色核验警告和错误结果的正文使用更深的语义文字色。原有规格色值继续用于强调、背景和边界。Introduce 沿用改版前工作区已确认的方案 B 开屏，以及 Explore SITAS 后的标尺展开。 [全局 Design Tokens](../src/styles/theme.css)

## 主题切换测试

- Chrome 实测 10 条路由，两种主题均通过桌面与模拟手机检查。全页无横向溢出，导航栏、页脚和页面变量的计算值与指定色值一致。
- 通过导航切换主题并跨路由、刷新。页面脚本尚未启动时已应用保存的浅色主题。
- Introduce 在约 78% 处来回切换主题，保持同一 WebGL 画布、滚动位置和进度。开屏在同一会话里保持已播放状态。
- Verify 执行核验后切换主题，文件、结果表、异常覆盖层结构和图像分析显示均保持一致。
- 实测 Verify 主按钮文字对比度为浅色 4.59∶1、深色 9.96∶1。四种结果标题测得 5.07∶1 至 8.90∶1，均达到 AA 普通文字的阈值 4.5∶1。文件选择和导航菜单有可见的键盘焦点。 [WCAG 2.2 文字对比度](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## 原有功能回归

- Explore SITAS 在不同主题、桌面与手机横竖屏展开标尺至 Stage 01。Skip Intro、ESC 和减少动态效果设置通过，减少动态效果时可查看静态产品图览。
- 六阶段浏览、碎片阶段反向定位、Basic 与 Pro 详情链接通过。相同转换进度的正反向桌面截图一致。
- Image Verify 实际通过 ECDSA 签名样本、SHA-256 清单样本、篡改图与异常标记、未签名图、不可读取文件，以及验证证书和篡改报告 PDF 导出。覆盖的是当前界面提供的核验路径。
- Features 下拉导航、移动端菜单、About 团队卡键盘翻面、Partnership 节点提示、中英文切换均通过。

## 生产构建

`npm run build`、`npm run experience:check`、`npm run lab:check`、`npm run lint` 和 `git diff --check` 均通过。独立发布候选从干净工作树执行 `npm ci`、`npm run build`，并生成 GitHub Pages SPA 所需的 `dist/404.html`。候选构建也通过了 10 条路由的桌面及模拟手机双主题浏览器检查。

## 尚未解决的问题

- Firefox、Safari 与手机真机尚未测试。Chrome 模拟手机已覆盖竖屏，并单独检查 Introduce 横屏。
- 当前两款产品详情页和部分技术示意区仍有原站的 `ASSET TBD` 占位。Partnership 的现有联络入口是邮件链接。
- Vite 仍提示延迟加载的 Three.js 分块约 637 kB。Lint 保留 5 项原有 React 警告。本次安装审计在原有 `jspdf` 和间接依赖 `dompurify` 上分别报告 `critical` 和 `moderate`。网站的 PDF 生成路径与依赖版本沿用现状。 [jsPDF 安全公告](https://github.com/parallax/jsPDF/security)

## GitHub Pages 部署

线上尚未更新。GitHub 集成写入返回 403，终端 Git 缺少写入凭据。检查时 `sitas.tech/introduce` 返回 HTTP 404，本机同一路径返回 HTTP 200。

候选发布提交是 `6e81b27721b78444e50231fc2382250c718d9fcb`。发布包包含与本地预览一致的网站源码及运行资源，可从官方仓库现有 `main`（`5e2a054`）快进。由具有官方仓库写权限的账号在仓库克隆内执行以下命令。 [Git 发布包](</Users/stella/Desktop/SITAS Phase06 交付/Phase06-colors-release.bundle>)

```bash
git switch main
git pull --ff-only origin main
git fetch "/Users/stella/Desktop/SITAS Phase06 交付/Phase06-colors-release.bundle" phase06-colors-release
git merge --ff-only FETCH_HEAD
git push origin main
```

如果 `main` 已有新提交并拒绝快进，请从 `FETCH_HEAD` 新建分支并走 PR。推送合并后，通过仓库现有 `Deploy GitHub Pages` 工作流确认发布，并实际打开线上 Introduce 与 Image Verify。 [GitHub Pages 工作流](../.github/workflows/deploy-pages.yml)

本机预览需要重启时，在 `SITAS Web` 目录运行 `npm run preview -- --host 127.0.0.1 --port 5187`。
