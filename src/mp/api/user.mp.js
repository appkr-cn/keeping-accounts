// 小程序用户态与用户接口
import { request } from '@/mp/api/client.mp.js'
import { hasCloud, getPlatform, getPlatformApi } from '@/mp/platform.mp.js'
import { buildSampleData } from '@/mp/sample.mp.js'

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

// 抖音端先触发端内登录态（callContainer 请求由抖音云自动注入 x-tt-openid）
function douyinLoginCode() {
  return new Promise((resolve, reject) => {
    const api = getPlatformApi()
    const login = api && typeof api.login === 'function' ? api.login.bind(api) : null
    const invoke = login || (typeof uni !== 'undefined' && typeof uni.login === 'function' ? uni.login.bind(uni) : null)
    if (!invoke) return resolve('')
    const opts = {
      force: true,
      success: (res) => resolve((res && res.code) || ''),
      fail: (err) => reject(new Error((err && (err.errMsg || err.message)) || '抖音登录失败'))
    }
    try { invoke(opts) } catch (e) { reject(e) }
  })
}

export const userApi = {
  async login() {
    if (getPlatform() === 'toutiao' && !hasCloud()) await douyinLoginCode()
    return request('/api/user/login')
  },
  profile: () => request('/api/user/profile'),
  register: (data) => request('/api/user/register', data, 'POST'),
  bindPhone: (phone) => request('/api/user/bind-phone', { phone }, 'POST')
}

// 公共示例数据（未登录）
export async function fetchPublicMock() {
  if (hasCloud()) return request('/api/public-mock', {}, 'GET')
  // 抖音未登录直接载入内置完整示例，不依赖服务端是否可访问
  return buildSampleData()
}

// OCR 识别（云端 / 服务端）
export const ocrApi = {
  recognize: (fileID) => request('/api/ocr', { fileID }, 'POST')
}