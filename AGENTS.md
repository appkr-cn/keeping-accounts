# AGENTS.md — 来上亿笔 协作规范

## 0. 一句话定位

uni-app(Vue3) + Vite 记账应用：`main` 只维护 H5 版本；微信小程序在 `mp/weixin` 分支，抖音小程序预留在 `mp/douyin` 分支。个人项目，公共业务以 `main` 为主干。

典型场景：记一笔收支、翻看历史账单、查看分类与愿望储蓄。

## 1. 核心规则（最高优先级）

**每次改完必须先自测、跑通受影响的功能，再回复。** 不允许在这些状态下说「完成」：

- 当前分支的构建不通过（`main` 跑 `build:h5`，`mp/weixin` 跑 `build:mp-weixin`，均须输出 `DONE Build complete`）
- 服务起不来、接口报错、页面白屏
- 改的交互没有实际点过
- 只改了代码没构建

## 2. 工作方式

- 先跑通功能，再调样式。功能没通时不要动像素。
- 细节不确定按最合理的方式做，回复里标注「这里按 X 处理」，不要停下来等确认。
- 不过度设计，不预留「以后可能」的扩展点。
- 一次改动控制在小范围，一个提交一件事，不顺手重构多个文件。
- 动数据模型、路由结构、公共组件、受保护区之前，先列改动点给方案，确认后再动手。
- 涉及的页面 / 模块用【】标注，例如【记一笔弹窗】【记录页日头行】。

## 3. 自测流程

1. **构建**：`main` 上 `npm run build:h5` 必须输出 `DONE Build complete`；平台分支验证对应平台的构建命令。
2. **接口冒烟**：后端起 `npm run server:dev`，curl `/api/health`、`/api/all`，确认返回结构完整。
3. **主流程**：记一笔（支出 / 收入）→ 记录页查看 / 编辑 / 删除 → 我的页统计；愿望攒钱绑定来源账户并扣减余额。
4. **端隔离回归**：H5 产物不混入云端模块，小程序云端链路不被改动；余额、信用卡、愿望统计不被破坏。
5. 任一步失败，先修再重跑；全部通过才汇报。

自测记录写进回复：跑了什么命令、结果如何、有没有跳过的检查。

## 4. 回复要求

- 说清改了哪些文件、为什么改、自测命令与结果。
- **服务在运行**才给地址，且只给本项目：本地开发 `http://127.0.0.1:5102`（`npm run dev:h5`），线上预览 `http://192.168.0.3:3102`（服务器上的正式版本）。
- 服务没跑、或只是方案阶段，不给任何地址。
- 不贴与本项目无关的链接或地址；有截图就给截图，没有就说明为什么没有。
- **回复末尾只附当前语义化版本号（`v1.x.x`，对应根 `package.json`）**，不附提交短 hash。

## 5. 技术栈与目录

| 层 | 目录 | 说明 |
|---|---|---|
| 前端 | `src/` | uni-app(Vue3) + Vite；`main` 只保留 H5，H5 dev 在 5102 |
| 后端 | `server/src/` | Express + better-sqlite3，dev 在 3102，数据落 `server/data` |
| 平台分支 | `mp/weixin` | 微信小程序适配代码与 `cloudfunctions/` 仅存在于该分支 |
| 部署 | `deploy/` | 发布与同步脚本（`release.mjs` / `ship.mjs`）；真实配置 `host.json` 不入库，示例模板存母版 `_shipkit/deploy/host.example.json` |

```
src/
├── pages/            dashboard / records / mine / settings/taxonomy
├── components/       record-dialog（记账弹窗）、category-stack（分类占比条）
├── shared/           config 字典种子、nav 导航适配、state H5 共用
├── h5/               store / api / db 本地仓储 / ocr 识别（.h5.js）
└── static/           静态资源

（微信小程序专属的 src/mp/ 与 cloudfunctions/ 只在 mp/weixin 分支维护）

server/src/
├── db.js             SQLite 连接、表结构、字段映射、示例种子
├── services.js       余额推算、本月收支与占比、近 7 天支出、全量聚合
└── index.js          express 路由 + 方舟 OCR 代理 + H5 静态托管
```

端隔离的目录归属、命名、引入路径细则见 [docs/CROSS-PLATFORM-ISOLATION.md](./docs/CROSS-PLATFORM-ISOLATION.md)。

```bash
npm run dev:h5          # H5 本地开发，端口 5102
npm run build:h5        # H5 生产构建，产物 dist/build/h5
npm run server:dev      # 本地后端 3102（--watch）
npm run release       # 发版：构建通过 → 升版本 → 冻结 CHANGELOG → commit + tag → push --follow-tags → 同步服务器
npm run push          # 快照交付：构建 → 要点记入未发布段 → chore 提交推 GitHub（不升版本、不打 tag）→ 同步服务器
npm run ship            # 构建 + 推前端产物到服务器（不升版本、不打标签）
npm run ship:server     # 构建 + 推前端与后端到服务器并重启（不升版本、不打标签）
```

## 6. 数据与接口

表：`expenses` / `incomes` / `credit_payments` / `wishes` / `meta`（字典 KV）。

- **余额按流水推算**：`currentBalance = 累计收入 − 累计支出 − 还款划出(sourceAccount) + 信用卡还款划入(cardType)`。
- 账户键：`wechat` / `bank_card` / `bocom_credit` / `cgb_credit`；信用卡为负债账户。
- 字典分组：`expenseCategories` / `incomeSources` / `accounts` / `creditCards`；默认种子在 `shared/config.js`，可在设置页「分类与账户管理」增删改。
- 字段映射集中在 `db.js`（DB 下划线列名 → 前端驼峰对象），不在组件里拼；接口返回驼峰、DB 列名下划线，转换只写一处。
- **OCR 通道**：H5 经 `/api/ocr` 代理走方舟豆包；小程序云函数降级链 方舟 → 微信印刷体 OCR → 腾讯云；腾讯云密钥只在云函数环境，本地后端不接。
- 改表结构必须写迁移，不允许让用户删库重建。
- 本地示例数据只在 H5 本地仓储 / 本地后端播种，不写进云端生产库。

## 7. 样式与设计

- **双主题体系**：全站提供两套可实时切换的界面风格，完整令牌与组件配方见 `docs/DESIGN-STYLES.md`。
  - **A · 晴空蓝**：浅蓝渐变底（`#d6e8ff → #e9f3ff → #f6fbff`）+ 白卡 + 亮蓝主色 `#3b82f6` + 柔蓝阴影；无描边，图标用浅彩圆底 + 彩色 emoji；收入绿 `#22c55e`，支出金额用主文字色；底部为浅蓝提示条。
  - **B · 奶油黄**：奶油米黄纸纹底（`#fff0c9 → #fff6e2 → #fffaf0` 暖黄渐变叠纸纹）+ 白卡 + 明黄主色 `#ffc83d` / 马克笔高亮 `#ffe066` + `#2b2b2b` 黑描边（3rpx）+ 硬阴影；图标用贴纸色方块（24rpx 圆角 + 黑描边）；收入橙红 `#ff6b35`，支出金额用主文字色；底部为浅蓝黑描边 CTA 横条“记一笔，让生活更有序！”。
- **落地方式**：主题令牌定义在 `src/App.vue` 的 `.theme-a` / `.theme-b` CSS 变量里；每个页面根节点绑定 `:class="'theme-' + theme"`（数据来自 `src/shared/theme.js` 的 `themeState.current`），组件样式统一写 `var(--token, $fallback)`，不再写死色值；`src/uni.scss` 保留为基础尺度令牌与兜底值。
- **主题状态**：`src/shared/theme.js` 维护 `themeState`（`'a' | 'b'`），`setTheme()` 负责持久化（storage key `keeping_theme`）并调用 `uni.setTabBarStyle` 同步底部导航配色；切换入口固定在首页顶部胶囊与「我的」页「界面风格」分段开关，两处联动。
- **切换口径**：主题只影响展示层（颜色、圆角、描边、阴影、图标底色、tabBar 色），不得改动账本数据、统计口径与接口；首页按参考稿重排（Hero 主卡 + 账户余额 + 快捷分类 + 最近记录 + 支出分类占比 + 近 7 天支出 + 主题专属底部条），数据字段全部来自现有 `store`。
- **底部导航**：H5 端由 `src/components/app-tabbar.vue` 自绘并跟随主题（A：白底 + 顶部细线 + 柔蓝上阴影，选中项为蓝色胶囊底白图标 + 蓝字；B：奶白底 + 3rpx 黑描边 + 硬阴影，选中项为黄色贴纸方块 + 黑字），原生 `tabBar` 在 H5 隐藏。
- **图标与辅助**：分类/来源 emoji 统一用 `catIcon(name, key)`，浅彩/贴纸底色统一用 `catTone(index, theme)` / `catToneByKey(key, theme)`，千分位金额用 `fmtMoney()`，不要在页面里各写一份映射。
- **基线约定**：内容区与底部导航限宽 `480px` 居中，宽屏两侧只留背景，不做横版自适应；文字字号、间距优先沿用 `src/uni.scss` 的 `$fs-*` / `$sp-*` 令牌。
- **【分支边界】**：`main` 只保留 H5 代码；微信小程序专属的 `src/mp/**`、`cloudfunctions/**` 与 `MP-WEIXIN` 条件编译块只在 `mp/weixin` 分支维护，不要带回 `main`。
- 内容差异靠 props / 数据驱动，禁止因为文案不同复制一个组件。

## 8. 测试与回归

- 当前无自动化测试；新增功能、修 bug 至少手动走通主流程，并在回复里记录走查路径。
- 后续补测试按单测 / 接口 / 端到端分层，主流程至少一条端到端。
- 测试环境隔离：独立端口、独立本地存储；测试代码不写死本机路径，探测不到就 SKIP 并退出 0。
- 断言用结构特征和状态判断，不写死具体文案、具体条数上界。

## 9. 版本与发布

- 版本号唯一来源：根 `package.json`；`release` 脚本同步根与 `server` 的 `package.json`。
- 版本位由改动性质决定：

| 改动 | 升位 |
|---|---|
| 不兼容的数据结构、接口、配置格式变更 | MAJOR |
| 向下兼容的新功能、版式重构、默认行为变化 | MINOR |
| 修缺陷、样式文案、内部重构 | PATCH |

- **三类操作不混用**：
  - `npm run release`（归档确定版本）：回归 + 过门禁 → 定版本位（默认自动判定 patch / minor，破坏性变更需显式 `--major`）→ 构建通过 → 升版本 → 冻结 CHANGELOG → `release: vX.Y.Z` 提交 + 注解标签 `vX.Y.Z` → `push --follow-tags` → 同步服务器；不再手工 `git commit` / `git push`。
  - `npm run push`（快照交付）：不升版本、不开版本节、不打 tag；构建通过 → 要点记入 CHANGELOG 未发布段 → `chore:` 提交 → `push --follow-tags` → 调 `ship` 同步服务器；用于把改动落到 GitHub 但不归档版本的日常交付。
  - `npm run ship`（只推产物）：只把本机构建产物同步到服务器，不升版本、不打标签、不动 Git；连后端并重启用 `npm run ship:server`。
- **触发权限**：`release`、`push` 与 `ship` 都必须由用户明确确认后执行，助手不自动跑；自测通过、改动先留在工作区，不擅自升版本、提交、打 tag、推送或部署。只有用户明确说「发版 / 发布 / 跑 release」才执行 release。
- **默认节奏**：release 不是默认收尾；改完代码、两端构建与接口自测通过后，默认 `ship` 推产物。需要把改动提交并推 GitHub 但不升版本用 `push`；release 仅在需要归档一个确定版本时手动执行。
- **版本号占用**：纯文档、测试、依赖升级不单独占版本号，随下一次 release 一起发。
- **CHANGELOG**：日常要点由 `push` 按 `--category`（默认「调整」）记入本地 `[未发布]` 段；手动 release 时脚本把未发布段冻结为新版本节；未预填时说明经 `--message` / `--notes` 传入。分类与写法见 `docs/GIT-RULES.md`。
- 打版后用 `grep -rn "<旧版本>"` 确认没有残留。
- 提交信息格式、tag 规则、CHANGELOG 细则见 `docs/GIT-RULES.md`，本文件不重复。

## 10. 部署

- 端口规则：本机前端 5102（510x 段）；本机 API 与线上同为 3102（310x 段），本地后端端口直接对齐服务器端口，不临时改。
- 形态：单进程后端 express 托管 H5 构建产物，服务器只开 3102。
- 服务器路径 `/opt/apps/keeping-accounts`，服务 `keeping-accounts.service`，健康检查 `/api/health`；SQLite 数据在 `server/data`，覆盖部署时不动。
- 服务器不构建、不装依赖；产物由本机 `npm run ship`（只推前端）或 `npm run ship:server`（连后端并重启）推送。
- H5 没有登录体系，只在内网用；若暴露到公网，必须在反代层加 Basic Auth 或限制内网访问。

## 11. 禁止事项

- 禁止提交 `dist/`、`node_modules/`、数据库文件、密钥、`deploy/host.json`。
- 禁止绕过接口直连数据库，或把业务规则复制到第二个地方。
- 禁止在组件里复制一份已有的业务逻辑（改一处忘一处）。
- 禁止把示例 / 演示数据写进生产库。
- 禁止在代码和文档里写死本机绝对路径、内网地址、个人账号。
- 禁止没构建、没自测就说完成。
- 禁止未经说明就改受保护区。

## 12. 已知陷阱

通用环境 / 工具陷阱（EBUSY 占用、旧 dist、探活重试等）见 `AGENTS.template.md` 第 12 节，这里只记录本项目专属项。按「现象 → 原因 → 正确做法」记录。

| 现象 | 原因 | 正确做法 |
|---|---|---|
| 改了 `config.local.js`，识别仍报未配置 | Vite 启动时读取配置，热更新不重载本地配置 | 重启 H5 dev server 后再验证 |
| H5 包里出现云端调用 / 头像选择 | 微信小程序代码被混入 `main` | `main` 不保留 `src/mp` / `cloudfunctions`，平台差异只在对应分支维护 |
| 方舟返回 400 ClosedEndpoint 或 404 ModelNotOpen | 模型接入点已关闭 / 未开通 / 模型名失效 | 查方舟可用模型列表，换账号已开通的模型 ID |
| 小程序端样式 / 行为被本次改动影响 | 把平台分支改动反向合回 main，或合并时覆盖了 MP 条件编译块 | 公共改动先提交 main，再合入 `mp/weixin`；平台分支不反向合并 |
| 底部导航不可见 | 外层 fixed 容器加了 `transform`，成为内层 fixed 的包含块，内层塌缩 | 外层不用 transform 居中，内层限宽 480px + `margin:0 auto` |
| 根 `package.json` 加 `type:module` 后 uni 插件报错 | 破坏 uni 插件 CJS 加载 | 根 `package.json` 不加 `type:module`，后端按 ESM 解析即可 |

## 13. 术语

| 词 | 含义 |
|---|---|
| H5 本地账本 | 浏览器端运行的免登录账本，数据存本机浏览器本地存储 |
| MP 微信小程序 | 微信小程序端，走云开发云函数与云端数据，代码在 `mp/weixin` 分支 |
| 云函数 | 小程序云端后端逻辑，位于 `cloudfunctions/accounting`（仅 `mp/weixin` 分支） |
| 条件编译 | 用 `#ifdef H5` / `#ifdef MP-WEIXIN` 在编译期按端裁剪代码；MP 块只在平台分支保留 |
| 设计令牌 | 集中定义的颜色 / 文字色 / 圆角 / 字号 / 间距等值，见 `src/uni.scss` |

---

规则变更直接改本文件；每条新规则补一句「为什么」，否则下一个人（或下一个 AI）一定会违反。
