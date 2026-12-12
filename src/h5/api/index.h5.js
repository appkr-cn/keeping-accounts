// H5 前端数据层：浏览器直连同源后端 /api 接口（替代旧的 localStorage 仓储）。
// 方法命名与旧 local-db / meta-db 保持同构，页面与弹窗仅切换 import 来源，不改业务流程。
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

// ---------- 愿望（amt 为旧仓储签名遗留，后端按 payload 落库） ----------
export const wishApi = {
  list: () => request('/api/wishes'),
  create: (payload) => request('/api/wishes', { method: 'POST', body: payload }),
  update: (id, fields) => request(`/api/wishes/${id}`, { method: 'PUT', body: fields }),
  remove: (id) => request(`/api/wishes/${id}`, { method: 'DELETE' })
}
