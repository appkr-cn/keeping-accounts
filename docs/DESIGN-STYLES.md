# 双主题设计样式规范（A 晴空蓝 / B 奶油黄）

本文件沉淀两套界面风格的提取结果、令牌表、组件配方与实现约定。改动任何页面样式前先读本文；落地令牌以 `src/App.vue` 的 `.theme-a` / `.theme-b` 为准。

- 参考来源：记账 App 首页双款设计稿（左 home-A 蓝渐变清新风，右 home-B 奶油黄手账贴纸描边风）。
- 主题状态：`src/shared/theme.js`
- 全局令牌：`src/App.vue`（`.theme-a` / `.theme-b`）
- 基础尺度令牌（兜底）：`src/uni.scss`（`$fs-*`、`$sp-*`、`$radius-*` 等）

---

## 1. 两套风格的一句话定义

| | A · 晴空蓝（home-A） | B · 奶油黄（home-B） |
|---|---|---|
| 关键词 | 蓝色渐变、轻盈、清爽、柔和投影 | 奶油纸纹、黑描边贴纸、马克笔高亮、手账便签 |
| 背景 | 浅蓝三段渐变 + 柔蓝光晕 | 暖黄渐变 + 极浅横线纸纹 |
| 主色 | 亮蓝 `#3b82f6`（主卡 `#7dbeff → #3b82f6`） | 明黄 `#ffc83d`，高亮 `#ffe066`，描边黑 `#2b2b2b` |
| 卡片 | 白底、无描边、柔蓝阴影 `0 12rpx 32rpx rgba(59,130,246,.12)` | 奶白底、3rpx 黑描边、硬阴影 `6rpx 6rpx 0 rgba(43,43,43,.16)` |
| 图标 | 浅彩圆底 + 彩色 emoji | 贴纸色方块（24rpx 圆角 + 3rpx 黑描边 + 微硬阴影） |
| 收入 / 支出 | 收入绿 `#22c55e`；支出金额用主文字色 `#1f2937` | 收入橙红 `#ff6b35`；支出金额用主文字 `#2b2b2b` |
| 底部条 | 浅蓝提示条：本月已记账 N 笔 + 箭头 | 浅蓝黑描边 CTA：记一笔，让生活更有序！+ 黑色胶囊按钮 |

---

## 2. 颜色与令牌

组件里**不写死主题色**，统一写 `var(--token, $fallback)`；新增主题令牌时同时补进 `App.vue` 的 `.theme-a` 与 `.theme-b`。

### 2.1 基础色

| 令牌 | A · 晴空蓝 | B · 奶油黄 | 说明 |
|---|---|---|---|
| `--bg` | `#eaf4ff` | `#fff8e8` | 页面底色（兜底） |
| `--bg-grad` | `linear-gradient(180deg,#d6e8ff,#e9f3ff 30%,#f6fbff)` | 纸纹 repeating-linear-gradient + `linear-gradient(180deg,#fff0c9,#fff6e2 36%,#fffaf0)` | 页面背景 |
| `--card` | `#ffffff` | `#fffdf6` | 卡片底 |
| `--card-soft` | `#f3f8ff` | `#fff4d6` | 卡内次级块（账户格、标签） |
| `--text-main` | `#1f2937` | `#2b2b2b` | 主文字 |
| `--text-sub` | `#64748b` | `#7a6c5b` | 次文字 |
| `--text-muted` | `#94a3b8` | `#a3937e` | 弱文字 |
| `--brand` | `#3b82f6` | `#ffc83d` | 主色（进度条、色块、高亮底） |
| `--brand-text` | `#3b82f6` | `#2b2b2b` | 主色文字（白底上可读） |
| `--brand-soft` | `rgba(59,130,246,.12)` | `#fff0b3` | 主色浅底 |
| `--brand-contrast` | `#ffffff` | `#2b2b2b` | 主色上的文字 |
| `--income` / `--income-amt` | `#22c55e` | `#ff6b35` | 收入 |
| `--expense-amt` | `#1f2937` | `#2b2b2b` | 支出金额 |
| `--danger` | `#ef4444` | `#ef4444` | 删除类操作 |
| `--line` / `--line-soft` | `#e6f0fc` / `#f2f8ff` | `#e9ddc4` / `#f8eed8` | 分割线 / 浅底 |

### 2.2 形状、描边与阴影

| 令牌 | A | B |
|---|---|---|
| `--radius-card` | `36rpx` | `32rpx` |
| `--radius-sub` | `28rpx` | `24rpx` |
| `--radius-chip` | `20rpx` | `20rpx` |
| `--stroke` / `--stroke-w` | `transparent` / `0rpx` | `#2b2b2b` / `3rpx` |
| `--shadow-card` | `0 12rpx 32rpx rgba(59,130,246,.12)` | `6rpx 6rpx 0 rgba(43,43,43,.16)` |
| `--shadow-soft` | `0 8rpx 22rpx rgba(59,130,246,.08)` | `4rpx 4rpx 0 rgba(43,43,43,.12)` |
| `--icon-radius` | `50%` | `24rpx` |
| `--icon-border` / `--icon-border-w` | `transparent` / `0rpx` | `#2b2b2b` / `3rpx` |
| `--icon-shadow` | `none` | `3rpx 3rpx 0 rgba(43,43,43,.22)` |

### 2.3 场景令牌

| 令牌 | A | B | 用途 |
|---|---|---|---|
| `--hero-bg` | `linear-gradient(135deg,#7dbeff,#4f9cf9 55%,#3b82f6)` | `linear-gradient(180deg,#fff4d2,#ffe9a8)` | 首页主卡 |
| `--hero-text` / `--hero-sub` | `#fff` / `rgba(255,255,255,.86)` | `#2b2b2b` / `#7a6c5b` | 主卡文字 |
| `--hero-pill-bg` / `--hero-pill-text` | `rgba(255,255,255,.22)` / `#fff` | `#fff` / `#2b2b2b`（带黑描边） | 本月结余胶囊 |
| `--hero-stat-bg` / `--hero-stat-stroke` | `#fff` / `transparent` | `#fff` / `#2b2b2b` | 主卡内三段统计 |
| `--hero-stat-text` / `--hero-stat-sub` | `#1f2937` / `#64748b` | `#2b2b2b` / `#7a6c5b` | 统计文字 |
| `--hero-stat-divider` | `#edf3fb` | `#f0e2c4` | 三段分隔线 |
| `--mascot-card-bg` / `--mascot-card-text` / `--mascot-card-stroke` | 蓝渐变 / `#fff` / `transparent` | `#ffc83d` / `#2b2b2b` / `#2b2b2b` | 吉祥物手持小卡 |
| `--primary-btn-bg` / `--primary-btn-text` | `#3b82f6` / `#fff` | `#2b2b2b` / `#fff` | 主按钮（记一笔、保存、选中态） |
| `--seg-bg` / `--seg-on-bg` / `--seg-on-text` | `#eef4ff` / `#3b82f6` / `#fff` | `#fff1cf` / `#2b2b2b` / `#fff` | 分段开关、弹窗 tab 底 |
| `--bank-bg` / `--bank-text` | 蓝渐变 / `#fff` | 黄渐变 `#ffd75e → #ffc83d` / `#2b2b2b` | 记录页银行卡头 |
| `--footer-bg` / `--footer-text` | `#dcecff` / `#3a6ea8` | `#fff1cf` / `#7a6c5b` | A 底部提示条 |
| `--cta-bg` / `--cta-text` / `--cta-btn-bg` / `--cta-btn-text` / `--cta-stroke` | （仅 B 使用） | `#cfe8ff` / `#2b2b2b` / `#2b2b2b` / `#fff` / `#2b2b2b` | B 底部 CTA 横条 |
| `--tab-bg` | `#ffffff` | `#fffdf6` | 底部导航底色（同步到 `uni.setTabBarStyle`） |

### 2.4 非令牌的固定配色

- **A 快捷分类金额色**（蓝/橙/紫/绿/玫红/青，取自分类浅底的同色系深阶）：`#2f7ad6`、`#c2811f`、`#7a5cd6`、`#2f9e63`、`#c94f8a`、`#2090a6`。
- **图标浅彩底**：A 用低饱和柔彩（`#e6f4ff`、`#fff2dc`、`#ece6ff`、`#e4f8ec`、`#ffe9f1`、`#e0f5f8`、`#fff0e0`、`#e9ecff`）；B 用贴纸色（`#bfe3ff`、`#ffe0a3`、`#e3d7ff`、`#d7f0c2`、`#ffd6cc`、`#c9eef5`、`#ffd9b8`、`#dfe3ff`），由 `catTone()` / `catToneByKey()` 统一取色。
- 三段统计图标底：A 收入 `#e2f8ea` / 支出 `#fff0d9` / 结余 `#e2efff`；B 收入 `#d7f0c2` / 支出 `#ffd6cc` / 结余 `#bfe3ff`。
- 主色高亮：B 主卡金额与品牌名用马克笔高亮（金额：`linear-gradient(180deg,transparent 62%,#ffd24d 62%,#ffd24d 94%,transparent 94%)`；标题：黄字 + 黑描边 + 硬阴影）。

---

## 3. 字体与排版层级

| 场景 | 字号 / 字重 | 说明 |
|---|---|---|
| 主卡大金额 | 76rpx / 800（整数）+ 38rpx / 700（小数）+ 34rpx 货币符 | 千分位逗号，`font-variant-numeric: tabular-nums` |
| 页面顶部品牌名 | 40rpx / 800；B 为 900 + 描边阴影 | 下方 21rpx 副标 |
| 区块标题 | 32rpx / 800 | 卡片内主标题 |
| 卡片/列表主文字 | 28rpx / 700 | 备注、分类名 |
| 金额（列表） | 30rpx / 800；B 为 900 | 右对齐、不换行 |
| 次要说明 | 21–22rpx / 400–600 | 日期 · 分类 · 账户 |
| 按钮 / 胶囊 | 23–24rpx / 700 | 圆角 999rpx |

间距沿用 `uni.scss`：`$sp-1..7`（8/12/16/20/24/32/40rpx）；卡片内边距：主卡 34rpx 30rpx 28rpx，普通卡 28rpx，账户格 18rpx。

---

## 4. 组件配方

### 4.1 卡片（`.card` 全局）
```scss
.card {
  background: var(--card, $card);
  border-radius: var(--radius-card, $radius);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, none);
}
```
页面根节点 `.page-wrap.theme-a` / `.theme-b` 提供变量作用域与背景：`background: var(--bg-grad); color: var(--text-main)`。

### 4.2 首页模块顺序（自上而下）
1. **顶栏**：左侧品牌名 + 副标（A：今天也要好好记账；B：记录每一笔，生活更有序）；右侧风格切换胶囊（`☁️ 晴空蓝` / `🎨 奶油黄`）+ 主按钮「＋ 记一笔」。
2. **Hero 主卡**：标签「账户总余额」（含测试数据小标）+ 千分位大金额 + 本月结余胶囊 + 吉祥物（🐰 + ¥ 小卡 + 星点，CSS 绘制）；下方白底三段统计（本月收入 💰 / 本月支出 🧾 / 本月结余 🐷）。
3. **账户余额卡**：2 列账户格（emoji 圆底/贴纸 + 账户名 + 余额）。
4. **快捷分类卡**：6 列等分（取支出分类前 5 个 + 「全部」），图标 + 名称 + 本月金额（无金额显示 `—`）。
5. **最近记录卡**：支出与收入合并按 `createdAt` 倒序取前 5 条，显示图标 + 备注/分类 + `日期 · 分类 · 账户` + 右侧金额（支出 `-¥` / 收入 `+¥`）；B 底部追加「查看更多记录 ∨」描边胶囊。
6. **支出分类占比卡**：`category-stack` 堆叠条 + 2 列图例（保留）。
7. **近 7 天支出卡**：柱状图（数值在上、胶囊轨道，A 蓝填充；B 白底黑描边轨道 + 黄填充）。
8. **主题专属底部条**：A 提示条（📒 本月已记账 N 笔 / 继续保持，养成记账好习惯！→）；B CTA 横条（✏️ 记一笔，让生活更有序！/ 每一笔都值得被记录 + 黑色胶囊「＋ 记一笔」）。

### 4.3 记录页（`pages/records/index.vue`）
- 顶栏卡 + 5 个分段 tab（`.on` 用 `--primary-btn-bg`）；日头保留日期、最大分类、日汇总。
- 记录卡图标由“分类色首字”升级为 emoji + 浅彩/贴纸底（`catToneByKey` / `catTone`）；金额支出用 `--expense-amt`，收入用 `--income-amt`。
- 余额/卡债/愿望的银行卡头用 `--bank-bg` / `--bank-text`；B 在卡头与内容间加黑描边分隔。
- 保留长按菜单、编辑、删除、还款、愿望购买等全部交互。

### 4.4 我的页（`pages/mine/index.vue`）
- 顶栏卡、用户卡、三格统计、菜单卡、说明卡全部走主题变量。
- 菜单卡新增「🎨 界面风格」行：分段开关 `A 晴空蓝` / `B 奶油黄`，调用 `setTheme('a' | 'b')`，实时联动首页与 tabBar。
- H5 块与 MP-WEIXIN 块保持隔离，主题改动只作用于 H5 块与共用样式变量。

### 4.5 记一笔弹窗（`components/record-dialog.vue`）
- 卡片 `--card` + 主题圆角/描边/阴影；tab 底 `--seg-bg`，选中 `--primary-btn-bg`；分类/账户 chips 用 `--card-soft` + 选中主按钮色；保存按钮主按钮色。

### 4.6 分类与账户管理（`pages/settings/taxonomy/index.vue`）
- 顶栏卡、分组卡、字典格、编辑弹窗全部走变量；字典格用 `--card-soft`，B 加黑描边。

### 4.7 底部导航（`components/app-tabbar.vue`）
- H5 端隐藏原生 `tabBar`，改由自绘组件固定贴底、限宽 480px 居中、带安全区；三页分别传 `active="home" / "records" / "mine"`，点击走 `uni.switchTab`。小程序端继续用原生 `tabBar`，不引用本组件。
- 图标为线性 SVG（`stroke="currentColor"`），随 `color` 自动换肤。
- **A · 晴空蓝**：导航条白底、顶部 1rpx `--line` 细线、柔蓝上阴影；选中项 = 蓝色胶囊底（`--brand`）+ 白色图标 + 蓝色加粗文字；未选中 = `--text-muted` 灰蓝线性图标。
- **B · 奶油黄**：导航条 `#fffdf6` 奶白底、顶部 3rpx `#2b2b2b` 黑描边、硬阴影；选中项 = 黄色贴纸方块（`#ffc83d` 底 + 3rpx 黑描边 + `3rpx 3rpx 0` 硬阴影）+ 黑色加粗文字；未选中 = `#a3937e` 棕色线性图标。
- 页面底部 `padding-bottom: calc(180rpx + env(safe-area-inset-bottom))` 预留导航高度；主题切换实时联动，无需重建导航。

---

## 5. 主题切换与持久化

```js
import { themeState, setTheme, themeName } from '@/shared/theme.js'

// 页面根节点
<view class="page-wrap" :class="'theme-' + theme"> ... </view>

// computed
theme() { return themeState.current }

// 切换
setTheme('a') // 或 'b'；内部写 storage('keeping_theme') 并调用 uni.setTabBarStyle
```

tabBar 配色：
- A：`color #8a94a6 / selectedColor #3b82f6 / backgroundColor #ffffff / borderStyle white`
- B：`color #8c7b6b / selectedColor #2b2b2b / backgroundColor #fffdf6 / borderStyle black`

默认主题：A（晴空蓝）。App 启动（`App.vue onLaunch`）时恢复上次选择并同步 tabBar。

---

## 6. 新增页面 / 组件的检查清单

1. 页面根节点绑定 `:class="'theme-' + theme"`，`theme` 取自 `themeState.current`。
2. 所有背景、文字、主色、描边、阴影、圆角用 `var(--*, $fallback)`，不写死主题色。
3. 分类类图标用 `catIcon()`，底色用 `catTone()` / `catToneByKey()`，金额用 `fmtMoney()`。
4. 主按钮用 `--primary-btn-bg` / `--primary-btn-text`；强调文字用 `--brand-text`；危险操作用 `--danger`。
5. 卡片直接加全局 `.card`；内嵌小块用 `--card-soft` / `--line-soft`。
6. 改完两端构建（`npm run build:h5` / `npm run build:mp-weixin`）并对照 A、B 两套截图走查：对比度、描边不断裂、长金额不换行溢出。
7. 不改动 `src/mp/**`、`cloudfunctions/**` 受保护区；不改动数据口径。

---

## 7. 文件索引

| 文件 | 作用 |
|---|---|
| `src/shared/theme.js` | 主题状态、持久化、tabBar 同步、emoji/色调/金额辅助 |
| `src/App.vue` | `.theme-a` / `.theme-b` 全局 CSS 变量、`.page-wrap`、`.card`、通用按钮 |
| `src/uni.scss` | 基础尺度令牌（字号/间距/圆角兜底） |
| `src/pages/dashboard/index.vue` | 双主题首页（按参考稿重排 + 主题专属底部条） |
| `src/pages/records/index.vue` | 记录页（分类 emoji、变量色、银行卡主题头） |
| `src/pages/mine/index.vue` | 我的页（含「界面风格」分段开关） |
| `src/pages/settings/taxonomy/index.vue` | 分类与账户管理（变量色） |
| `src/components/category-stack.vue` | 支出占比堆叠条与图例 |
| `src/components/record-dialog.vue` | 记一笔弹窗 |
| `src/components/app-tabbar.vue` | H5 自绘底部导航（跟随双主题） |