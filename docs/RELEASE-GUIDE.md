# 发布与部署指南（跨项目复用）

一套「本机构建 → 产物同步服务器」的通用流程；发版（升版本、打标签）为手动可选。新项目按第 3、5 节接入即可。

## 1. 流程概览

**默认链路 · `ship`（日常推产物，不升版本、不打标签）**

```
本机构建前端
  → 打包产物 scp 上传
  → 远端原子替换（先解到临时目录再切过去）
  → 写 VERSION，循环探活最多 15 秒
```

**快照交付 · `push`（把改动落到 GitHub，不归档版本）**

```
检测工作区改动 → 构建
  → 要点记入 CHANGELOG 未发布段（--category，默认调整）
  → git add -A / chore 提交 / push origin HEAD --follow-tags
  → 再走 ship 链路同步产物（不升版本、不开版本节、不打 tag）
```

**手动可选 · `release`（归档一个确定版本时才跑）**

```
检测工作区改动 → 门禁 / tag 查重 → 构建
  → 升 patch 版本并同步各 package.json
  → 冻结 CHANGELOG 未发布段
  → git add -A / 注解标签 / push origin HEAD --follow-tags
  → 再走 ship 链路同步产物
```

三类操作，不要混用：

| 命令 | 做什么 | 什么时候用 |
|---|---|---|
| `ship`（默认） | 只把本机构建产物同步到服务器，**不升版本、不打标签** | 日常改完代码推产物验证 |
| `push`（快照交付） | 构建 + 要点记入未发布段 + `chore:` 提交推 GitHub + 同步产物，**不升版本、不打标签** | 改动要落到 GitHub 但不归档版本 |
| `release`（手动可选） | 升版本 + 构建 + `release: vX.Y.Z` 提交 + 注解标签 + `--follow-tags` 推送 + 同步产物 | 需要交付 / 归档一个确定版本时 |

## 2. 前置条件

**本机**
- Node 20+、npm、git；`tar`、`ssh`、`scp`（Windows 自带 OpenSSH 客户端）。
- 仓库已配远端 `origin`，主干 `main`。

**服务器**
- Ubuntu，Node 20+；应用由 systemd 托管。
- 服务器**不构建、不日常装依赖**（首次上线装一次生产依赖，之后只推产物）。
- 本机到服务器已配 SSH 免密（ED25519）。注意：`scp` 端口用大写 `-P`，`ssh` 端口用小写 `-p`。

## 3. 新项目接入步骤

1. 从模板项目复制 `deploy/` 下三个入库脚本：
   - `deploy/ship.mjs`（产物同步，默认链路）
   - `deploy/push.mjs`（快照交付，不升版本、不打 tag）
   - `deploy/release.mjs`（发版归档，手动可选）
2. 复制母版 `_shipkit/deploy/host.example.json` 为项目 `deploy/host.json`（**不入库**，见第 11 节），按第 4 节填好字段。
3. 在根 `package.json` 接入脚本：

   ```json
   {
     "release": "node deploy/release.mjs",
     "push": "node deploy/push.mjs",
     "ship": "npm run build && node deploy/ship.mjs",
     "ship:server": "npm run build && node deploy/ship.mjs --server --restart"
   }
   ```

4. `.gitignore` 增加：

   ```
   deploy/host.json
   ```

5. **目录映射**：本机构建源 `distDir`（uni 产物默认 `dist/build/h5`）；远端托管目录 `remoteDist`（后端 `express.static` 指向的目录，如 `client/dist`）。两者可以不同，脚本分别处理。
6. **版本同步**：脚本以根 `package.json` 为唯一数据源，同步项目内存在的子包 `package.json`（如 `server/`、`client/`，有则同步，没有则跳过）。

## 4. 配置字段对照

`deploy/host.json`（示例模板存母版 `_shipkit/deploy/host.example.json`，真实配置忽略）：

| 字段 | 说明 | 默认值 |
|---|---|---|
| `host` | 服务器地址 | 必填 |
| `user` | SSH 用户 | 必填 |
| `sshPort` | SSH 端口 | `22` |
| `appDir` | 远端应用目录 | 必填 |
| `service` | systemd 服务名 | 取 `appDir` 末段 |
| `appPort` | 后端健康检查端口；留空则不探活 | 空 |
| `healthPath` | 健康检查路径 | `/api/health` |
| `distDir` | 本机构建产物目录 | `dist/build/h5` |
| `remoteDist` | 远端托管目录 | 同 `distDir` |
| `serverDir` | 后端目录（`--server` 时同步） | `server` |

## 5. 服务器首次上线

- 目录约定：`/opt/apps/<name>`；专用系统用户 `app-<name>`，无登录 shell。
- systemd unit 要点：
  - `WorkingDirectory=/opt/apps/<name>`
  - `Environment=NODE_ENV=production`、`Environment=PORT=<端口>`、`Environment=TZ=Asia/Shanghai`（应用按本地日期判断“今天”，时区必须锁定）
  - `ExecStart=/usr/bin/node server/src/index.js`
  - `Restart=always`、`RestartSec=3`
- 首次在服务器装一次生产依赖；之后 `ship` 只推产物，不动 `node_modules`。
- 健康检查：`GET http://127.0.0.1:<appPort><healthPath>`，返回 `{"ok":true}`。
- 数据库等易变数据放 `server/data/`，部署不覆盖。

> 服务器建壳用母版 `_shipkit/provision.sh`（用户 / 目录 / unit）；不在服务器上 clone + install + build（内存不足易 OOM）。

## 6. 日常命令

| 命令 | 作用 |
|---|---|
| `npm run ship`（默认） | 只推前端产物，不升版本、不打标签 |
| `npm run ship:server` | 推前端 + 后端并重启服务 |
| `npm run push`（快照交付） | 提交改动落 GitHub：记入未发布段、`chore:` 提交推库并同步产物，不升版本、不打标签 |
| `npm run release`（手动可选） | 归档版本：升版本、冻结 CHANGELOG、打标签并推送 |

仅手动 `release` 时适用的选项：

- `--server`：连后端一起同步并重启
- `--no-ship`：只推 GitHub，不动服务器
- `--no-bump`：不升版本（只提交推送）
- `--minor` / `--major`：升 minor / major 版本位
- `--bump patch|minor|major`：显式指定版本位（最高优先）
- `--no-auto`：关闭自动判定，默认 patch
- `--dry-run`：只打印将执行的动作，不真正改动
- `--message` / `--notes`：写进 CHANGELOG 与提交信息

`push` 另支持 `--category`：未发布段分类（新增 / 调整 / 修复 / 移除，默认「调整」）；`--server` / `--no-ship` / `--dry-run` / `--message` / `--notes` 与上表一致。

**版本位判定**

- 修 bug / 小调整 → PATCH
- 兼容新功能 / 版式重构 → MINOR
- 不兼容的数据结构、接口、配置格式变更 → MAJOR

## 7. CHANGELOG 边界

- 条目在未发布阶段人工补充到 `## [未发布]` 段，只在本地记录，写「改了什么 + 对使用者的影响」。
- `push` 把要点按分类记入未发布段；只有手动 `release` 时，脚本才把未发布段冻结为新版本节并在顶部新开空段；脚本只做段落归集与版本号写入，**不代写条目**。
- 版本节格式：`## vX.Y.Z — YYYY-MM-DD`；分类固定为 `新增 / 调整 / 修复 / 移除 / 废弃 / 安全`，空段不写。

## 8. 产物与数据边界

- 服务器不构建、不跑 `npm install`（除首次上线）。
- 部署不覆盖数据库、上传文件、`node_modules`。
- 后端代码改动走 `ship:server`（推 `src` + `package.json` 并重启）；纯前端改动走 `ship`。

## 9. 端口规划

- 后端端口用 `310x` 段，每个项目一个，互不冲突；前端 dev 用 `510x` 段。
- 服务器防火墙只放行 SSH 与项目端口段。

## 10. 常见排障

- **线上样式 / 内容没变**：服务器跑的是旧产物，重新 `ship` 并看返回的 `VERSION`。
- **健康检查 15 秒无响应**：`journalctl -u <service> -n 40 --no-pager` 看日志。
- **构建报 EBUSY 句柄锁**：等几秒重试。
- **云端 import 混入 H5 产物**：云端引用必须包进端条件编译；H5 产物不依赖云函数。
- **OCR 返回 400 ClosedEndpoint / 404 ModelNotOpen**：模型接入点关闭或未开通，换账号已开通的模型 ID。
- **根 `package.json` 不要加 `"type": "module"`**：会破坏 uni 插件的 CJS 加载；`server/package.json` 可以是 `type: module`。

## 11. 入库 / 忽略清单

**入库**：`deploy/ship.mjs`、`deploy/push.mjs`、`deploy/release.mjs`、`package.json` 脚本与规范文档。

**忽略**：`deploy/host.json`（含服务器地址）、`dist/`、`node_modules/`、数据库文件、密钥。

## 12. 项目内对应文件

- 产物同步（默认）：`deploy/ship.mjs`
- 快照交付（不升版本、不打 tag）：`deploy/push.mjs`
- 发版归档（手动可选）：`deploy/release.mjs`
- 配置示例：母版 `_shipkit/deploy/host.example.json`（复制为项目 `deploy/host.json`）
- 提交 / 标签 / CHANGELOG 细则：`docs/GIT-RULES.md`
- 协作规范：`AGENTS.md`
