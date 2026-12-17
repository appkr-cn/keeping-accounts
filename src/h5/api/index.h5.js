// H5 前端数据层：浏览器直连同源后端 /api 接口（替代旧的 localStorage 仓储）。
// 统一走同源后端 /api，页面与弹窗直接调用各业务 api。
// 开发态由 vite 把 /api 代理到本地后端（见 vite.config.js）；生产态后端 express 直接托管产物。

async function request(path, { method = 'GET', body } = {}) {
  const opt = { method, headers: { 'Content-Type': 'application/json' } }
  if (body != null) opt.body = JSON.stringify(body)
  const res = await fetch(path, opt)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `请求失败 ${res.status}`)
  return data
}

// ---------- 聚合 ----------
export const api = {
  // 全量数据（收支 / 还款 / 愿望 / 余额 / 统计）
  getAll: () => request('/api/all'),
  // 整份字典
  getMeta: () => request('/api/meta'),
  // 更新单个字典分组，返回最新整份字典
  saveGroup: (key, list) => request(`/api/meta/${key}`, { method: 'POST', body: { list } })
}

// ---------- 账单数据管理 ----------
export const dataApi = {
  backup: () => request('/api/backup'),
  importBackup: (payload) => request('/api/import', { method: 'POST', body: payload }),
  ensureSample: () => request('/api/sample/ensure', { method: 'POST' }),
  loadSample: () => request('/api/sample/load', { method: 'POST' }),
  clearSample: () => request('/api/sample', { method: 'DELETE' }),
  clearAll: () => request('/api/all', { method: 'DELETE' })
}

// ---------- 账户余额校准（仅银行账户/电子钱包；信用卡走还款） ----------
export const balanceApi = {
  set: (accountType, balance) => request(`/api/balances/${accountType}`, { method: 'PUT', body: { balance } })
}

// ---------- 支出 ----------
export const expenseApi = {
  list: () => request('/api/expenses'),
  create: (payload) => request('/api/expenses', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/api/expenses/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/api/expenses/${id}`, { method: 'DELETE' })
}

// ---------- 收入 ----------
export const incomeApi = {
  list: () => request('/api/incomes'),
  create: (payload) => request('/api/incomes', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/api/incomes/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/api/incomes/${id}`, { method: 'DELETE' })
}

// ---------- 信用卡还款 ----------
export const creditApi = {
  list: () => request('/api/credit-payments'),
  create: (payload) => request('/api/credit-payments', { method: 'POST', body: payload }),
  remove: (id) => request(`/api/credit-payments/${id}`, { method: 'DELETE' })
}

// ---------- 愿望（存钱金额并入 savedAmount/savedCount，余额由服务端按 wishes 推算） ----------
export const wishApi = {
  list: () => request('/api/wishes'),
  create: (payload) => request('/api/wishes', { method: 'POST', body: payload }),
  update: (id, fields) => request(`/api/wishes/${id}`, { method: 'PUT', body: fields }),
  remove: (id) => request(`/api/wishes/${id}`, { method: 'DELETE' })
}
