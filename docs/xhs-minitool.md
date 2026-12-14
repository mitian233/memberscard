# MembersCard 小红书小工具离线包

小工具分支：`feat/xhs-minitool`。正常 Web 项目仍使用 `pnpm dev` / `pnpm build`；小工具用独立的入口和构建，不依赖 Web 路由、分析脚本、外部字体或者网络请求。

## 构建

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm type-check
pnpm lint
pnpm build:xhs
```

需要本机有 `zip` 命令。输出目录 `dist-xhs/`，交付包 `memberscard-minitool.zip`；上传 ZIP 而非目录或源码。打包脚本在压缩前审计经典 ES2017 JS、HTML 入口、包内资源和 CSS 基线，并按 10 MiB 上限拦截。可独立复查：`node scripts/audit-xhs.mjs dist-xhs`。

## Web 与小红书一起维护

两端共用编辑器、模板和 Fabric 渲染代码，不维护两条长期分支。正常 Web 入口和发布命令仍是 `pnpm build`（`dist/`），小红书用 `pnpm build:xhs`（`dist-xhs/` 与 ZIP）。改动合入前用 `pnpm verify:builds` 同时构建两端，检查 Web 产物没有小红书桥接、进度提示、兼容样式或离线素材。最后再分别发布；给小红书 ZIP 记录对应的提交 SHA，真机通过后再提审。

小红书入口独占 SDK、兼容补丁、字体、窗口布局和兼容 CSS；构建时另外替换导出组件和导出流程。共享组件的选图、字体、尺寸监听等环境差异由编译常量区分，Web 保留现有布局、路由及下载/剪贴板流程。相册写入依旧在用户第二次真实点击时触发；发笔记显示基于阶段的进度提示，无虚假百分比。

## 改动范围

- `vite.xhs.config.ts`、`package.json`、`pnpm-lock.yaml`、`tsconfig.node.json`、`eslint.config.mjs`、`.gitignore`：独立 IIFE 构建、目标与产物管理。
- `scripts/package-xhs.mjs`、`scripts/audit-xhs.mjs`、`scripts/xhs-css.mjs`：放置静态入口与资源，转换旧内核 CSS 基线，审计和打包。
- `src/xhs/index.html`、`main.ts`、`layout.css`、`windowLayout.ts`、`runtimeCompat.ts`：静态首屏、单入口、原生按钮避让、软键盘视口、Flex gap 检测及当前依赖所需的运行时回退。
- `src/xhs/miniTool.ts`、`useCardExportWorkflow.ts`：4× PNG 走临时文件，再进入发笔记或保存系统相册；非容器环境只给提示。
- `src/xhs/avatarPreview.ts`、`src/editor/avatarUpload.ts`、`src/templates/*CardTemplate.ts`、`src/fabric/browserResources.ts`、`src/xhs/fonts.css` 和 `src/xhs/assets/`：超大头像选图缩放、离线 WebP 与 Poppins 400/700、系统中日文字体与字体等待。
- `src/components/editor/{CardEditorWorkspace,CardInspector,CardToolbar,EditorDialog,ExportActions,FabricCardCanvas,FullPreviewShell}.vue` 和 `src/composables/useCardEditor.ts`：容器文案、画布和编辑界面兼容回退。
- `tests/unit/xhsMiniTool.spec.ts`、`tests/component/{CardEditorWorkspace,EditorDialog}.spec.ts`：宿主接口、低版本和缺少宿主等分支，以及布局静态约束。

## 创服验收

用**同一份 ZIP**，依次在创服平台模拟器、Android 真机扫码、iOS 真机扫码。优先检查首屏、模板切换和撤回、长文字编辑、相册选图、键盘遮挡、胶囊留白、拒绝相册权限后的提示、3840×2560 保存结果，以及发笔记是否带图并预填文案。发笔记只拉起发布页，不替用户发布。

普通浏览器和本地模拟宿主只用于回归检查，不能替代平台模拟器或真机；ES2017 静态审计也不等于物理 Chrome 61 / Android 8.1 实测。接口版本以[官方文档](https://miniapp-sandbox.xiaohongshu.com/minitool/doc)为准。

## 本次构建验证

- 单测和组件测试 320 项通过；类型检查、Lint、小工具构建和常规 Web 构建通过。
- 在 Chromium 158 测试夹具里验证了脚本关闭时的静态首屏，并在移除选定新 API 的条件下模拟了新版相册、旧版相册、发笔记及无宿主提示。解码了传给 `writeTempFile` 的 PNG 头，确认 3840×2560；后续发布页和相册调用只传临时路径。检查了无外网请求，使用了禁止内联脚本与网络连接的本地 CSP。没有连接小红书或实际发布笔记。
- 附件附带的审计脚本检查了输出目录和 ZIP；另用项目审计检查经典脚本、包内引用和旧式 CSS 颜色值。三项官方平台／真机步骤及 Chrome 61 未实测。

## JS-MEDIA-001 修复

保存相册现在分两步：“保存到相册”仅导出 PNG 并生成容器临时文件；“确认保存到相册”在真实点击回调内同步发起原生写入。取消、页面卸载、没有浏览器激活状态的点击或脚本合成点击都不会触发相册写入；权限拒绝不会自动重试。保留 3840×2560 导出与按客户端版本选择新旧相册接口。成品 JS 保持可读格式，构建审计直接检查两个原生相册调用所在的事件回调。

本次 323 项测试通过。Chromium 模拟宿主验证两种相册接口均只在确认时调用，合成点击与取消均不写入；平台复审及真机未确认。

最终复审：创服平台接受了直接绑定确认按钮点击回调的 ZIP，显示「部署成功」。未发布，Android/iOS 真机待验。
