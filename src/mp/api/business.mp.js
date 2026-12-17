// 小程序业务 API：字段与 H5 / 云函数路由保持一致
import { request } from '@/mp/api/client.mp.js'

// ---------- 聚合 ----------
export const allApi = {
  get: () => request('/api/all')
}

// ---------- 支出 ----------
export const expenseApi = {
  list: () => request('/api/expenses'),
  stats: () => request('/api/expenses/stats'),
  groupByDate: () => request('/api/expenses/group-by-date'),
  dailySummary: () => request('/api/expenses/daily-summary'),
  create: (data) => request('/api/expenses', data, 'POST'),
  update: (id, data) => request(`/api/expenses/${id}/update`, data, 'POST'),
  remove: (id) => request(`/api/expenses/${id}/delete`, {}, 'POST')
}

// ---------- 收入 ----------
export const incomeApi = {
  list: () => request('/api/incomes'),
  stats: () => request('/api/incomes/stats'),
  dailySummary: () => request('/api/incomes/daily-summary'),
  create: (data) => request('/api/incomes', data, 'POST'),
  update: (id, data) => request(`/api/incomes/${id}/update`, data, 'POST'),
  remove: (id) => request(`/api/incomes/${id}/delete`, {}, 'POST')
}

// ---------- 余额（含余额校准）----------
export const balanceApi = {
  list: () => request('/api/balances'),
  set: (accountType, balance) => request(`/api/balances/${accountType}`, { balance }, 'PUT')
}

// ---------- 信用卡还款 ----------
export const creditApi = {
  list: () => request('/api/credit-payments'),
  summary: () => request('/api/credit-payments/summary'),
  create: (data) => request('/api/credit-payments', data, 'POST'),
  remove: (id) => request(`/api/credit-payments/${id}/delete`, {}, 'POST')
}

// ---------- 愿望 ----------
export const wishApi = {
  list: () => request('/api/wishes'),
  create: (data) => request('/api/wishes', data, 'POST'),
  update: (id, data) => request(`/api/wishes/${id}/update`, data, 'POST'),
  remove: (id) => request(`/api/wishes/${id}/delete`, {}, 'POST')
}

// ---------- 数据管理 ----------
export const dataApi = {
  backup: () => request('/api/backup'),
  importBackup: (payload) => request('/api/import', { ...payload, replace: true }, 'POST'),
  ensureSample: () => request('/api/sample/ensure', {}, 'POST'),
  loadSample: () => request('/api/sample', {}, 'POST'),
  clearSample: () => request('/api/sample', {}, 'DELETE'),
  clearAll: () => request('/api/all', {}, 'DELETE')
}