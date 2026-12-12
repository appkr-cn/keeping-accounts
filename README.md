# 来上亿笔 · uniapp-accounting

uni-app(Vue3) + Vite 记账应用：H5 端为本地免登录账本，微信小程序端为云端账本。

## 技术栈

- uni-app 3 + Vue 3 + Vite
- 微信小程序云开发（云函数）
- 方舟豆包视觉模型（账单截图识别，H5 经本地中转代理调用）

## 快速开始

```bash
# 安装依赖
npm install

# H5 本地开发（端口 5102）
npm run dev:h5

# H5 生产构建（产物 dist/build/h5）
npm run build:h5

# 微信小程序开发预览
npm run dev:mp-weixin

# 小程序生产构建（产物 dist/build/mp-weixin）
npm run build:mp-weixin
```

## 两端架构

| 端 | 数据存储 | 登录 | 识别链路 | 代码归属 |
|---|---|---|---|---|
| H5 | 浏览器本地存储（`account_local_db`） | 免登录 | 本地代理 `/api/ocr` → 方舟 | `src/h5/`：`db/local-db.h5.js`、`ocr/recognize.h5.js`、`store.h5.js` |
| 微信小程序 | 云端数据库 + 本地缓存 | 微信登录 | 云函数 OCR | `src/mp/`：`api/index.mp.js`、`ocr/recognize.mp.js`、`store.mp.js`、`cloudfunctions/` |

共用逻辑放 `src/shared/`（状态、枚举配置、导航适配）。改动前先确认归属哪一端。

## 截图识别配置（H5）

1. 复制 `src/config.local.example.js` 为 `src/config.local.js`；
2. 在方舟控制台创建 API Key，填入 `ARK_API_KEY`，确认 `ARK_MODEL` 为账号已开通的视觉模型；
3. 重启 H5 dev server 生效。

> `config.local.js` 已在 `.gitignore`，真实 Key 不会提交。

## 目录

```
src/
├── pages/        # dashboard / records / mine 页面
├── components/   # 记账弹窗、环形图
├── shared/       # 两端共用：状态、枚举配置、导航适配
├── h5/           # 仅 H5：本地仓储、H5 识别、H5 数据层（.h5.js 后缀）
├── mp/           # 仅小程序：云端接口、识别、数据层（.mp.js 后缀）
└── static/       # 静态资源
cloudfunctions/   # 小程序云函数（仅小程序）
```

## 协作规范

见 [AGENTS.md](./AGENTS.md)；Git 提交、发布与部署、CHANGELOG 规则见 [docs/GIT-RULES.md](./docs/GIT-RULES.md)；跨端目录、命名、构建隔离规则见 [docs/CROSS-PLATFORM-ISOLATION.md](./docs/CROSS-PLATFORM-ISOLATION.md)；这套发布部署流程如何复用到其他项目，见 [docs/RELEASE-GUIDE.md](./docs/RELEASE-GUIDE.md)。
