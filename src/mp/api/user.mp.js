// 小程序用户态与用户接口
import { request } from '@/mp/api/client.mp.js'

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

export const userApi = {
  login: () => request('/api/user/login'),
  profile: () => request('/api/user/profile'),
  register: (data) => request('/api/user/register', data, 'POST'),
  bindPhone: (phone) => request('/api/user/bind-phone', { phone }, 'POST')
}

// 公共示例数据（未登录）
export function fetchPublicMock() {
  return request('/api/public-mock', {}, 'GET')
}

// OCR 识别（云端 / 服务端）
export const ocrApi = {
  recognize: (fileID) => request('/api/ocr', { fileID }, 'POST')
}