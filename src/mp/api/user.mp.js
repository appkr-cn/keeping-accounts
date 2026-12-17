// 小程序用户态与用户接口
import { request } from '@/mp/api/client.mp.js'
import { hasCloud, getPlatformApi } from '@/mp/platform.mp.js'
import { buildSampleData } from '@/mp/sample.mp.js'

const USER_KEY = 'account_user'
const DOUYIN_OPENID_KEY = 'account_douyin_openid'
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

// 抖音一键登录：调用端内登录能力拿到 code，生成并持久化本机用户标识
function douyinLoginCode() {
  return new Promise((resolve, reject) => {
    const api = getPlatformApi()
    const login = api && typeof api.login === 'function' ? api.login.bind(api) : null
    const invoke = login || (typeof uni !== 'undefined' && typeof uni.login === 'function' ? uni.login.bind(uni) : null)
    if (!invoke) return reject(new Error('当前环境不支持抖音登录'))
    const opts = {
      force: true,
      success: (res) => {
        if (res && res.code) resolve(res.code)
        else reject(new Error('未获取到抖音登录凭证'))
      },
      fail: (err) => reject(new Error((err && (err.errMsg || err.message)) || '抖音登录失败'))
    }
    try { invoke(opts) } catch (e) { reject(e) }
  })
}

function getDouyinOpenid(code) {
  let id = uni.getStorageSync(DOUYIN_OPENID_KEY)
  if (!id) {
    const seed = String(code || Date.now())
    id = 'tt_' + seed.slice(-24) + '_' + Math.random().toString(36).slice(2, 8)
    uni.setStorageSync(DOUYIN_OPENID_KEY, id)
  }
  return id
}

export const userApi = {
  async login() {
    if (hasCloud()) return request('/api/user/login')
    const code = await douyinLoginCode()
    return { openid: getDouyinOpenid(code), platform: 'toutiao', isLocal: true }
  },
  async profile() {
    if (hasCloud()) return request('/api/user/profile')
    return { profile: getUser() || {} }
  },
  async register(data) {
    if (hasCloud()) return request('/api/user/register', data, 'POST')
    const u = { ...(getUser() || {}), ...(data || {}) }
    setUser(u)
    return { profile: u }
  },
  async bindPhone(phone) {
    if (hasCloud()) return request('/api/user/bind-phone', { phone }, 'POST')
    const u = { ...(getUser() || {}), phone }
    setUser(u)
    return { ok: true, phone }
  }
}

// 公共示例数据（未登录）
export async function fetchPublicMock() {
  if (hasCloud()) return request('/api/public-mock', {}, 'GET')
  // 抖音端直接载入内置完整示例，不依赖服务端是否可访问、也不污染 H5 账本
  return buildSampleData()
}

// OCR 识别（云端 / 服务端）
export const ocrApi = {
  recognize: (fileID) => request('/api/ocr', { fileID }, 'POST')
}