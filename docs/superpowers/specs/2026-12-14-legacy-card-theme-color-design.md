# 经典版会员证主色调自定义设计

## 1. 目标与边界

为经典版（`legacy`）会员证模板增加「主色调自定义」能力：用户在保留原版版式与视觉风格的前提下，可以通过预设色板或自定义取色器实时更改经典版会员证的主色调，并支持 4× PNG 高清导出与一键重置。

### 明确边界（Non-Goals）

- **新版（`current`）保持完全不变**：新版顶部为固定五色渐变，不配置 `theme`，也不显示任何主题色控件。
- **不改变既有几何与交互契约**：画布尺寸（`960×640`，`radius: 40`）、文本字段坐标与字号、头像 `cover` 边界钳制、4× PNG 导出倍率与剪贴板行为均保持不变。
- **`oldVerBg.svg` 固有尺寸不变**：必须保留 `width="840" height="560" viewBox="0 0 840 560"`（`tests/unit/cardAssetDimensions.spec.ts` 对此有断言）。
- **不新增第三个控制台 Tab**：继续保持 `基本信息` / `头像位置` 双 Tab 结构。

---

## 2. 色彩体系与派生算法（`src/editor/cardTheme.ts`）

经典版原版中所有彩色元素共有 3 处、2 个色阶，其余元素（顶部 `BanG Dream! Girls Band Party!` `#e6e4e5`、RiNG Logo、正文字段及免责声明 `#000`）均为中性色：

| 卡面元素 | 原位置 | 默认色值 | 语义色槽 (`colorRole`) |
| :--- | :--- | :--- | :--- |
| 横向主色色带 (`theme-banner`) | `oldVerBg.svg` 第 2 个 `<path>` | `#77bbdd` (`#7bd`) | `primary` |
| 右侧五角星暗纹 (`theme-star`) | `oldVerBg.svg` 第 1 个 `<path>` | `#d8e8f2` | `tint` |
| 左侧头像底框 (`avatar-background`) | `legacyCardTemplate.ts` | `#d8e8f2` | `tint` |
| 横幅标题 (`theme-banner-title`) | `oldVerBg.svg` 第 3 个 `<path>` (`MEMBER'S CARD`) | `#ffffff` | `onPrimary` |

### 2.1 工具函数设计

新增 `src/editor/cardTheme.ts`：

1. **`normalizeHexColor(input: string): string | null`**
   - 去除首尾空白，支持可选 `#` 前缀，支持 3 位（`#rgb`）与 6 位（`#rrggbb`）十六进制颜色。
   - 合法时返回统一小写 6 位格式（如 `#77bbdd`），非法时返回 `null`。

2. **`deriveLegacyThemePalette(primaryColor: string): LegacyThemePalette`**
   - 返回 `{ primary: string; tint: string; onPrimary: string }`。
   - 若传入值无法通过 `normalizeHexColor` 解析，回退到默认主色 `#77bbdd`。
   - **`primary`**：标准化后的 `#rrggbb`。
   - **`tint`**：
     - 当 `primary === '#77bbdd'` 时，精确返回 `'#d8e8f2'`，确保默认状态与原版像素级一致。
     - 其余颜色在 sRGB 空间与 `#ffffff` 混合（约 `28% primary + 72% #ffffff`）；当 `primary` 相对亮度过高（WCAG 相对亮度 `> 0.90`，接近纯白）时，对混合结果做轻微加深/钳制，保证五角星暗纹和头像底框在白色卡面上依然可辨识。
   - **`onPrimary`**：
     - 基于 `primary` 的 WCAG 相对亮度计算与 `#ffffff` 及 `#1f2937` 的对比度（或相对亮度阈值），中等及深色背景（含 `#77bbdd`）返回 `'#ffffff'`；当用户选择极亮颜色（如亮黄 `#ffdd00`）时自动切换为 `'#1f2937'`，保证 `MEMBER'S CARD` 清晰可读。

### 2.2 预设色板（`legacyCardTemplate.theme.presets`）

提供 BanG Dream! 企划代表色预设（仅改 `primaryColor`，**不覆盖**用户已输入的 `bandName`）：

- Morfonica（默认浅蓝）：`#77bbdd`
- Poppin'Party：`#ff3377`
- Afterglow：`#ee3344`
- Pastel＊Palettes：`#33ddaa`
- Roselia：`#3344aa`
- Hello, Happy World!：`#ffdd00`
- RAISE A SUILEN：`#22cccc`
- MyGO!!!!!：`#3388bb`
- Ave Mujica：`#881144`

---

## 3. Fabric 渲染层与增量 Patch 改造

采用 **「Fabric 原生矢量图层 + 纯中性文字 SVG 叠层」** 方案：改色走现有 `applyCardPatchToScene` 同步内存改 `fill` 路径，拖动取色器时 60fps 零异步重载、零闪烁，且 4× PNG 导出保持纯矢量清晰度。

### 3.1 拆分 `src/assets/oldVerBg.svg`

- 保留 `<svg data-name="图层_8" xmlns="http://www.w3.org/2000/svg" width="840" height="560" viewBox="0 0 840 560">` 外框尺寸不变。
- 移除第 1 条路径（五角星 `#d8e8f2`）、第 2 条路径（横幅 `#7bd`）和第 3 条路径（`MEMBER'S CARD` `#fff`）。
- 仅保留第 4 条路径（`BanG Dream! Girls Band Party!` `#e6e4e5`）作为固定中性文字叠层。

### 3.2 扩展类型定义（`src/types/card.ts`）

- 新增：
  - `export type CardThemeColorRole = "primary" | "tint" | "onPrimary";`
  - `export interface CardThemePreset { id: string; label: string; color: string; }`
  - `export interface CardThemeDefinition { defaultPrimaryColor: string; presets: readonly CardThemePreset[]; }`
- `CardDocument` 与 `CardDocumentDefaults` 新增可选字段 `primaryColor?: string`。
- `CardTemplateDefinition` 新增可选字段 `theme?: CardThemeDefinition`。
- `CardPatch` 新增联合分支：`{ type: "themeColor"; value: string }`。
- `CardStaticRectDefinition`、`CardStaticCircleDefinition`、`CardStaticTextDefinition` 增加可选 `colorRole?: CardThemeColorRole`。
- 新增 `CardStaticPathDefinition`：
  - `type: "path"`
  - `path: string`（SVG `d` 字符串）
  - `fill: string`
  - `left?: number`、`top?: number`、`scaleX?: number`、`scaleY?: number`
  - `colorRole?: CardThemeColorRole`

### 3.3 工厂支持 `type: 'path'`（`src/fabric/objectFactories.ts`）

- 引入 `Path`（来自 `fabric`），在 `createStaticFabricObject` 中处理 `case "path":`。
- **关键陷阱（Fabric v7 `Path` 定位机制）**：
  - `new Path(definition.path, ...)` 会自动计算 `pathOffset` 并把 `path.left`、`path.top` 设为该路径在原 SVG 坐标系下的包围盒左上角（`minX`, `minY`）。
  - 将 `840×560` SVG 坐标等比缩放到 `960×640` 画布（`scaleX = 960 / 840`, `scaleY = 640 / 560`）时，**绝对不能把 `left`/`top` 强行设为 `0`**，否则五角星和 `MEMBER'S CARD` 会偏移到画布左上角！
  - 正确做法：先创建 `const path = new Path(definition.path, { ...createStaticObjectOptions(definition.id), fill: definition.fill, originX: "left", originY: "top" })`，再按 `definition.left ?? path.left * scaleX`、`definition.top ?? path.top * scaleY` 以及 `scaleX`、`scaleY` 设置位置与缩放，使路径精确落回原 `viewBox` 对应位置。

### 3.4 更新 `src/templates/legacyCardTemplate.ts`

- `defaults` 增加 `primaryColor: "#77bbdd"`。
- 增加 `theme: { defaultPrimaryColor: "#77bbdd", presets: [...] }`。
- `staticObjects` 按以下渲染顺序定义（保证头像仍插在 `avatar-background` 之后）：
  1. `card`（`rect`，`960×640`，`radius: 40`，`fill: "#fff"`）
  2. `theme-star`（`path`，原 `oldVerBg.svg` 第 1 条五角星路径 `m689.8 284.8-28.9-124.5-90.8 82.8-124.6-10.3 44.7 118.5L445 469.9l122.2-9.2 92.9 84.1 28.2-124L793.9 353z`，`scaleX: 960 / 840`，`scaleY: 640 / 560`，`fill: "#d8e8f2"`，`colorRole: "tint"`）
  3. `theme-banner`（`rect`，`left: 0`，`top: (104.7 * 640) / 560`，`width: 960`，`height: (58 * 640) / 560`，`fill: "#77bbdd"`，`colorRole: "primary"`）
  4. `theme-banner-title`（`path`，原 `oldVerBg.svg` 第 3 条 `MEMBER'S CARD` 路径，`scaleX: 960 / 840`，`scaleY: 640 / 560`，`fill: "#fff"`，`colorRole: "onPrimary"`）
  5. `background`（`image`，`oldVerBg.svg` 中性文字叠层，`left: 0`，`top: 0`，`width: 960`，`height: 640`，`radius: 40`）
  6. `avatar-background`（`rect`，`left: 87`，`top: 221`，`width: 305`，`height: 368`，`radius: 0`，`fill: "#d8e8f2"`，`colorRole: "tint"`）
  7. `logo`、`disclaimer-marker-1`、`disclaimer-marker-2`、`disclaimer-text-1`、`disclaimer-text-2`（保持不变）。

### 3.5 场景构建与增量 Patch（`src/fabric/*`）

- `src/fabric/types.ts`：`FabricCardScene` 增加 `themedObjects: ReadonlyArray<{ role: CardThemeColorRole; object: FabricObject }>`（或可选数组，建议必填以保持类型严格）。
- `src/fabric/renderCardDocument.ts`：
  - 若 `template.theme` 存在，在构建 `staticObjects` 前计算 `palette = deriveLegacyThemePalette(document.primaryColor ?? template.theme.defaultPrimaryColor)`。
  - 对带有 `colorRole` 的静态对象直接赋予对应 `palette[colorRole]` 作为初始 `fill`（同时收集到 `scene.themedObjects`）。
  - 因 `exportCardPng` 也复用 `renderCardDocument`，导出无需额外逻辑即可自动渲染自定义主色调。
- `src/fabric/applyCardPatchToScene.ts`（以及 `cardCanvasController.ts` 中 `applyPatch` 的 `scene` 参数类型）：
  - 处理 `case "themeColor":`：
    - 校验模板具备 `theme` 配置，调用 `deriveLegacyThemePalette(patch.value)`。
    - 遍历 `scene.themedObjects`，按 `role` 更新 `object.set({ fill: palette[role] })`（或 `set("fill", ...)`），调用 `canvas.requestRenderAll()`。
    - 返回 `{ kind: "applied", field: null, error: null }`。

---

## 4. 文档与编辑器状态流（`cardDocument.ts` & `useCardEditor.ts`）

- **`src/editor/cardDocument.ts`**：
  - `createCardDocument(template)`：当 `template.defaults.primaryColor !== undefined` 时写入 `document.primaryColor`。
  - 新增 `updateCardPrimaryColor(document, color)` 与 `resetCardPrimaryColor(document, template)`。
- **`src/composables/useCardEditor.ts`**：
  - `documentsEqual` 与 `isDirty` 纳入 `primaryColor` 比较：更改主色调后自动标记为「已修改」，触发「全部重置」与切换模板确认弹窗。
  - 新增 `updatePrimaryColor(color: string)`：校验当前模板支持 `theme`、标准化 HEX 色值，更新 `activeDocument` 并发送 `kind: "patch"`（`{ type: "themeColor", value: normalized }`）。
  - 新增 `resetPrimaryColor()`：恢复为 `template.defaults.primaryColor` 并发送对应 `themeColor` patch。

---

## 5. UI 交互实现（`CardInspector.vue`、`CardEditorWorkspace.vue`、`CardEditorView.vue`）

### 5.1 布局位置

- 在 `CardInspector.vue` 的 **`基本信息` 面板底部**（`v-if="props.template.theme && props.document.primaryColor !== undefined"`）新增「主题色调」区块。
- 切换到「新版」时该区块自然隐藏，不破坏双 Tab 顶角圆角与视觉对齐。

### 5.2 控件组成与样式规范

1. **预设色点组**：
   - 使用 `role="group"` 与 `aria-label="主题色预设"`，渲染 `props.template.theme.presets` 中的圆点按钮。
   - 激活态使用 `aria-pressed` 与外环高亮，支持浅/深色模式边框对比度及 `:focus-visible` 焦点环。
2. **自定义取色凹槽（复用 `.field-pill` 拟物样式）**：
   - 左侧：原生 `<input type="color">` 包裹的圆形/圆角色块触发器（`@input` 实时触发 `update-primary-color`，拖动过程画布 60fps 实时变色）。
   - 中间：HEX 文本输入框（大写/小写兼容展示，输入合法 HEX 实时提交；失焦时若输入非法则回退为当前有效色值）。
   - 右侧：胶囊按钮 `重置`（`data-reset-primary-color`，视觉对齐文字字段的重置按钮）。
3. **无障碍与响应式**：
   - 尊重 `props.disabled`（加载/导出期间禁用全部预设按钮、取色器、输入框与重置按钮）。
   - 移动端（`@media (max-width: 64rem), (pointer: coarse)`）确保可交互控件满足 `44×44px` 最小触摸尺寸，尊重 `prefers-color-scheme: dark` 与 `prefers-reduced-motion`。
4. **事件透传**：
   - `CardInspector.vue` → `CardEditorWorkspace.vue` → `CardEditorView.vue` 透传 `update-primary-color` 与 `reset-primary-color`，分别调用 `editor.updatePrimaryColor` 与 `editor.resetPrimaryColor`。

---

## 6. 测试与验收标准

### 6.1 测试要求

- **单元测试**：
  - `tests/unit/cardTheme.spec.ts`：覆盖 `normalizeHexColor`、`deriveLegacyThemePalette`（含默认 `#77bbdd` → `#d8e8f2` 精确还原、高亮度黄色切换深色 `onPrimary`、近白输入 `tint` 保护）。
  - `tests/unit/cardDocument.spec.ts`、`tests/unit/useCardEditor.spec.ts`：覆盖 `primaryColor` 初始化、`isDirty` 判定、`updatePrimaryColor` / `resetPrimaryColor` / `resetAll` / 模板切换重置与确认流。
  - `tests/unit/legacyCardTemplate.spec.ts`、`tests/unit/cardAssetDimensions.spec.ts`：更新并锁定经典版结构与 `oldVerBg.svg` 尺寸。
  - `tests/unit/fabricLeafObjects.spec.ts` / `renderCardDocument.spec.ts` / `applyCardPatchToScene.spec.ts` / `exportCard.spec.ts`：验证 Fabric `Path` 缩放后位置对齐、`themedObjects` 初始上色与增量 `themeColor` patch 同步更新、以及带自定义主色的 `exportCardPng`。
- **组件测试**：
  - `tests/component/CardInspector.spec.ts`、`tests/component/CardEditorWorkspace.spec.ts`、`tests/component/CardEditorView.spec.ts`：验证经典版显示主题色控件、新版隐藏、点击预设/取色器/HEX 输入/重置按钮触发正确事件与画布同步、`disabled` 禁用态。

### 6.2 验收命令

全部变更完成后必须通过以下全部检查：

- `pnpm test`
- `pnpm type-check`
- `pnpm lint`
- `pnpm build`
