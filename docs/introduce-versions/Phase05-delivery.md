# SITAS Phase 05 · 绿色开屏与正式 Introduce

[打开本机生产版 `/introduce`](http://127.0.0.1:5187/introduce)

桌面 `SITAS Web` 中的正式路由已接入绿色开屏和此前完成的六阶段动画。可访问的项目和备份里找到的是旧粉绿开屏的源码，因此沿用已有显微图、读取和扫描逻辑、字体与品牌图形，补齐了莫奈绿背景、样本完整性提示和开屏转场。横标尺和字符在转场中展开，并落到 Stage 01 的坐标。开屏独立计时。正常结束和 Skip Intro 均从 Global Progress 0 进入。

首次从首页 `/` 或 `/introduce` 进入时每标签页会话播放一次。首次从 `/` 进入会在转场时前往 `/introduce`。产品、Image Verify 和其他功能的直达链接保留各自的目的地，`/#products` 继续直达已编号的 Home 产品片段。正式 Introduce 的六阶段结束后接原有介绍资料及链接。

## 实录

- [浅色完整录屏](phase05-review/phase05-light.mp4)，39.63 秒。
- [深色完整录屏](phase05-review/phase05-dark.mp4)，39.60 秒。
- [浅色的核验提示](phase05-review/light-verification.png)、[横格转场](phase05-review/light-transition.png)、[Stage 01](phase05-review/light-digital-origin.png)、[Pro 双机](phase05-review/light-pro.png)。
- [深色的核验提示](phase05-review/dark-verification.png)、[横格转场](phase05-review/dark-transition.png)、[Stage 01](phase05-review/dark-digital-origin.png)、[Pro 双机](phase05-review/dark-pro.png)。

## 浏览器与构建检查

| 检查 | 结果 |
|---|---|
| 开屏与转场 | 浅色从 `/introduce`、深色从 `/` 完整运行。异常文案显示为演示样本，标尺展开后停在 Stage 01，键盘焦点交给标题。 |
| 跳过及滚动 | Skip Intro、触控、立即快速滚动、滚到 Pro、反向返回 Stage 01 均通过。同一碎片进度的正反向抽帧一致。 |
| 偏好及导航 | 浅深色和中英文切换、刷新及会话内返回通过。Basic 和 Pro 链接及原正文可访问。Image Verify 的样本实际显示 `Attested · hash match`。 |
| 资源 | Basic GLB、表面采样、碎片清单、压缩碎片数据和 Pro GLB 在开屏期间各下载一次。开屏结束前 WebGL 初始化次数为 0。 |
| 降级 | 禁用 WebGL、网络失败、减少动态效果以及约 10 FPS 的人工调度压力均切到图览。挂起模型请求时先显示 Stage 01，之后进入静态图览。 |
| Production Build | 网站、动画实验室和六阶段体验类型检查通过。正式构建和候选发布构建的 60 个生产文件逐文件一致。GitHub Pages 的 `dist/404.html` 已生成。 |

Chrome 158、Apple M5 Pro 辅助测试。

| 环境 | 活动帧数 | 中位 FPS | 第 95 百分位帧间隔 |
|---|---:|---:|---:|
| 桌面 1440×900 | 311 | 60 | 16.7 ms |
| 模拟手机触屏 390×844 | 312 | 60 | 16.7 ms |

手机真机和 Safari 的性能尚待测。Vite 报告 Three.js 延迟加载分块大小约 637 KB，gzip 约 160 KB。页面在绿色开屏期间预热此代码。

[浏览器测试数据](phase05-review/production-tests.json) · [降级复测](phase05-review/resilience.json) · [手机 Pro 终帧](phase05-review/mobile-pro.png)

## 源码与备份

| 路径 | 作用 |
|---|---|
| `src/App.tsx`、`src/pages/HomePage.tsx` | 开屏会话和转场控制，首页进入正式独立路由。 |
| `src/components/IntroduceIntro.tsx`、`src/components/introduce-intro.css` | 绿色开场、读取和核验状态、标尺转场、主题融合、跳过。 |
| `src/components/introduce-experience/` | 品牌与 Stage 01 可复用的轻量终端画面。 |
| `src/pages/IntroducePage.tsx`、`demos/introduce-experience/src/Experience.tsx` | 正式页面、六阶段布局、静态图览、原介绍内容。 |
| `demos/introduce-experience/src/{assets,sequence,useExperience}.ts` | 预加载、现有场景资源及滚动控制，正式页面隐藏调试面板。 |
| `demos/animation-lab/src/terminalGrid.ts`、`materialization.ts`、`stage.ts`、`fragments.ts` | 共享字形和标尺坐标，接入预下载资源，复用原装配与碎片数据。 |

[完整发布文件清单](Phase05-files.txt) · [替换前页面与开屏源码备份](Phase05-before.zip)

## GitHub Pages 发布

线上尚未发布。现有仓库为 `JJZHANG0/SITAS_OFFICIAL_WENSITE`，`.github/workflows/deploy-pages.yml` 在 `main` 推送后构建并发布至 GitHub Pages。GitHub 集成写入返回 403 `Resource not accessible by integration`，当前终端 Git 也没有可用的推送凭据。正式候选提交为 `fdb27d0238de70326c1d6442eafb2283d0c59361`，父提交为 `5e2a0549070ab655de97767b8511d5f70f3abb71`。

已构建并验证 [Git 发布包](Phase05-release.bundle)。在具有仓库 GitHub 写权限的克隆内运行以下命令。

```bash
git switch main
git pull --ff-only origin main
git fetch "/Users/stella/Desktop/SITAS Web/docs/introduce-versions/Phase05-release.bundle" phase05-introduce-green
git merge --ff-only FETCH_HEAD
git push origin main
```

如果 `main` 已经前进且无法快进合并，可将发布包的提交放到分支后创建 PR，由现有流程合并。发布后在 GitHub Actions 的 `Deploy GitHub Pages` 中查看对应提交，部署完成后用新标签页打开 `https://sitas.tech/introduce`。

本机预览端口关闭后，可从桌面 `SITAS Web` 目录运行 `npm run preview -- --host 127.0.0.1 --port 5187`。
