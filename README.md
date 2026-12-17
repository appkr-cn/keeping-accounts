# 来上亿笔 · uniapp-accounting

uni-app(Vue3) + Vite 记账应用。`main` 分支只开发并发布 **H5 版本**；微信小程序与抖音小程序分别放在独立平台分支。

## 分支规划

| 分支 | 用途 | 构建命令 |
|---|---|---|
| `main` | H5 正式开发线 | `npm run dev:h5`、`npm run build:h5` |
| `mp/weixin` | 微信小程序（含 `src/mp/`、`cloudfunctions/`） | `npm run dev:mp-weixin`、`npm run build:mp-weixin` |
| `mp/douyin` | 抖音小程序（含 `src/mp/`、`server/`，后端使用抖音云数据库） | `npm run dev:mp-toutiao`、`npm run build:mp-toutiao` |

公共业务先在 `main` 修改，再合入平台分支；平台分支只提交各自平台适配，不反向合并回 `main`。

## 技术栈

- uni-app 3 + Vue 3 + Vite
- Express + better-sqlite3（H5 后端与本地数据）
- 方舟豆包视觉模型（账单截图识别，H5 经 `/api/ocr` 代理调用）

## 快速开始（main / H5）

```bash
# 安装依赖
npm install

# H5 本地开发（端口 5102）
npm run dev:h5

# H5 生产构建（产物 dist/build/h5）
npm run build:h5
```

## 目录

```
src/
├── pages/        # dashboard / records / accounts / mine / settings
├── components/   # 记账弹窗、底部导航
├── shared/       # 状态、枚举配置、导航适配
├── h5/           # H5 数据层、本地仓储、识别（.h5.js）
└── static/       # 静态资源
server/           # Express + SQLite 后端
```

微信小程序专属的 `src/mp/`、`cloudfunctions/` 与 `MP-WEIXIN` 条件编译代码只在 `mp/weixin` 分支维护。

## 截图识别配置（H5）

1. 复制 `src/config.local.example.js` 为 `src/config.local.js`；
2. 在方舟控制台创建 API Key，填入 `ARK_API_KEY`，确认 `ARK_MODEL` 为账号已开通的视觉模型；
3. 重启 H5 dev server 生效。

> `config.local.js` 已在 `.gitignore`，真实 Key 不会提交。

## 抖音云部署（mp/douyin）

- 服务：`laishangyibi`，服务 ID `1mnk6vsz2sjky`，Env `env-5cB8EjAulP`
- 部署方式：抖音云控制台关联 Git 仓库，选择 `mp/douyin` 分支，根目录 `Dockerfile` 构建，容器监听 8000 端口
- 云组件：在抖音云控制台启用「云数据库」，新建集合 `accounting_ledgers`（权限选「所有用户不可读写」，仅服务端 SDK 读写；已用 `DY_LEDGER_COLLECTION` 覆盖集合名）
- 身份隔离：抖音端请求走 `tt.createCloud(...).callContainer()`，由抖音云自动注入 `x-tt-openid`，后端按 openid 每人一份账本文档
- 可选环境变量：`ARK_API_KEY`、`ARK_MODEL`（账单截图识别）
- 本地开发：`cd server && npm install && npm start`；未设置 `CLOUD_ENV` 时自动使用 `server/data/ledgers/` JSON 文件存储（已忽略提交）

## 协作规范

见 [AGENTS.md](./AGENTS.md)；Git 提交、发布与部署、CHANGELOG 规则见 [docs/GIT-RULES.md](./docs/GIT-RULES.md)；这套发布部署流程如何复用到其他项目，见 [docs/RELEASE-GUIDE.md](./docs/RELEASE-GUIDE.md)。