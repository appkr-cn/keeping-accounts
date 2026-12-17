// 统一 API 层：调用云函数 accounting，按 _openid 隔离；未登录用 public-mock
import { CLOUD_ENV, FN_NAME } from '@/shared/config.js'

function getWx() {
  // eslint-disable-next-line no-undef
  return typeof wx !== 'undefined' ? wx : uni
}

// 云函数调用（带 3 次重试）
function cloudCall(path, body = {}, method = 'GET', retry = 3) {
  const wxapi = getWx()
  return new Promise((resolve, reject) => {
    let attempt = 0
    const run = () => {
      attempt++
      wxapi.cloud.callFunction({
        name: FN_NAME,
        data: { path, body, method },
        success: (res) => {
          const r = res.result || {}
          if (r.ok) resolve(r)
          else if (attempt < retry) setTimeout(run, 500)
          else reject(new Error(r.error || '请求失败'))
        },
        fail: () => {
          if (attempt < retry) setTimeout(run, 600)
          else reject(new Error('网络错误，请稍后重试'))
        }
      })
    }
    run()
  })
}

// ---------- 登录态 ----------
const USER_KEY = 'account_user'
export function getUser() {
  return uni.getStorageSync(USER_KEY) || null
}
export function setUser(u) {
  uni.setStorageSync(USER_KEY, u || null)
}
export function isLoggedIn() {
  const u = getUser()
  return !!(u && u.openid)
}
export function clearUser() {
  uni.removeStorageSync(USER_KEY)
}

// ---------- 支出 ----------
export const expenseApi = {
  list: () => cloudCall('/api/expenses'),
  stats: () => cloudCall('/api/expenses/stats'),
  groupByDate: () => cloudCall('/api/expenses/group-by-date'),
  dailySummary: () => cloudCall('/api/expenses/daily-summary'),
  create: (data) => cloudCall('/api/expenses', data, 'POST'),
  update: (id, data) => cloudCall(`/api/expenses/${id}/update`, data, 'POST'),
  remove: (id) => cloudCall(`/api/expenses/${id}/delete`, {}, 'POST')
}

// ---------- 收入 ----------
export const incomeApi = {
  list: () => cloudCall('/api/incomes'),
  stats: () => cloudCall('/api/incomes/stats'),
  dailySummary: () => cloudCall('/api/incomes/daily-summary'),
  create: (data) => cloudCall('/api/incomes', data, 'POST'),
  update: (id, data) => cloudCall(`/api/incomes/${id}/update`, data, 'POST'),
  remove: (id) => cloudCall(`/api/incomes/${id}/delete`, {}, 'POST')
}

// ---------- 余额 ----------
export const balanceApi = {
  list: () => cloudCall('/api/balances')
}

// ---------- 信用卡还款 ----------
export const creditApi = {
  list: () => cloudCall('/api/credit-payments'),
  summary: () => cloudCall('/api/credit-payments/summary'),
  create: (data) => cloudCall('/api/credit-payments', data, 'POST'),
  remove: (id) => cloudCall(`/api/credit-payments/${id}/delete`, {}, 'POST')
}

// ---------- 愿望 ----------
const makeWishApi = (res) => ({
  list: () => cloudCall(`/api/${res}`),
  create: (data) => cloudCall(`/api/${res}`, data, 'POST'),
  update: (id, data) => cloudCall(`/api/${res}/${id}/update`, data, 'POST'),
  remove: (id) => cloudCall(`/api/${res}/${id}/delete`, {}, 'POST')
})
export const wishApi = makeWishApi('wishes')

// ---------- 用户 ----------
export const userApi = {
  login: () => cloudCall('/api/user/login'),
  profile: () => cloudCall('/api/user/profile'),
  register: (data) => cloudCall('/api/user/register', data, 'POST'),
  bindPhone: (phone) => cloudCall('/api/user/bind-phone', { phone }, 'POST')
}

// ---------- OCR ----------
export const ocrApi = {
  recognize: (fileID) => cloudCall('/api/ocr', { fileID }, 'POST')
}

// ---------- 公共测试数据（未登录）----------
export async function fetchPublicMock() {
  return cloudCall('/api/public-mock', {}, 'GET')
}

// ---------- 本地缓存（离线兜底）----------
const CACHE_KEY = 'account_cache'
export function getCache() {
  return uni.getStorageSync(CACHE_KEY) || null
}
export function setCache(data) {
  uni.setStorageSync(CACHE_KEY, data)
}

// 初始化云开发
let inited = false
export function initCloud() {
  if (inited) return
  const wxapi = getWx()
  if (wxapi.cloud) {
    wxapi.cloud.init({ env: CLOUD_ENV, traceUser: true })
    inited = true
  }
}
