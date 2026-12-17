// 小程序网络层：微信走云函数；抖音走抖音云 callContainer（自动注入 x-tt-openid）；其余走外部 HTTP 接口
import { CLOUD_ENV, FN_NAME, MP_HTTP_BASE, DOUYIN_ENV_ID, DOUYIN_SERVICE_ID } from '@/shared/config.js'
import { getPlatformApi, getPlatform, hasCloud, initPlatformCloud } from '@/mp/platform.mp.js'

function cloudCall(path, body, method, retry) {
  const api = getPlatformApi()
  return new Promise((resolve, reject) => {
    let attempt = 0
    const run = () => {
      attempt++
      api.cloud.callFunction({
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

// 将云函数风格路由转换为自有后端 REST 路由
export function translateHttpRoute(path, method) {
  const m = path.match(/^\/api\/(expenses|incomes|wishes|credit-payments)\/([^/]+)\/(update|delete)$/)
  if (m) {
    return { path: `/api/${m[1]}/${m[2]}`, method: m[3] === 'delete' ? 'DELETE' : 'PUT' }
  }
  if (path === '/api/sample' && method === 'POST') return { path: '/api/sample/load', method: 'POST' }
  return { path, method }
}

let dyCloud = null
function getDyCloud() {
  if (dyCloud) return dyCloud
  if (getPlatform() !== 'toutiao') return null
  const api = getPlatformApi()
  if (!api || typeof api.createCloud !== 'function') return null
  try {
    dyCloud = api.createCloud({ envID: DOUYIN_ENV_ID, serviceID: DOUYIN_SERVICE_ID })
  } catch (e) {
    dyCloud = null
  }
  return dyCloud
}

function parseBody(data) {
  if (typeof data !== 'string') return data || {}
  try { return JSON.parse(data) } catch (e) { return { error: data } }
}

function handleResult(res, attempt, retry, resolve, reject, run) {
  const r = parseBody(res && res.data)
  const statusCode = Number((res && res.statusCode) || 200)
  const okStatus = statusCode >= 200 && statusCode < 300
  if (okStatus && r.ok !== false && !r.error) resolve({ ok: true, ...r })
  else if (attempt < retry) setTimeout(run, 500)
  else reject(new Error(r.error || r.message || `请求失败 ${statusCode}`))
}

// 抖音云内网调用：请求头由平台自动注入 x-tt-openid
function containerCall(path, body, method, retry) {
  const cloud = getDyCloud()
  if (!cloud || typeof cloud.callContainer !== 'function') return httpCall(path, body, method, retry)
  const route = translateHttpRoute(path, method)
  return new Promise((resolve, reject) => {
    let attempt = 0
    const run = () => {
      attempt++
      const init = {
        method: route.method,
        header: { 'Content-Type': 'application/json' },
        timeout: 15000
      }
      if (route.method !== 'GET' && body != null) init.body = body
      cloud.callContainer({
        path: route.path,
        init,
        success: (res) => handleResult(res, attempt, retry, resolve, reject, run),
        fail: (err) => {
          if (attempt < retry) setTimeout(run, 600)
          else reject(new Error((err && (err.errMsg || err.message)) || '网络错误，请稍后重试'))
        }
      })
    }
    run()
  })
}

function httpCall(path, body, method, retry) {
  if (!MP_HTTP_BASE) return Promise.reject(new Error('未配置小程序 HTTP 接口地址（VITE_MP_HTTP_BASE）'))
  const route = translateHttpRoute(path, method)
  const url = MP_HTTP_BASE.replace(/\/$/, '') + route.path
  const httpMethod = route.method
  return new Promise((resolve, reject) => {
    let attempt = 0
    const run = () => {
      attempt++
      uni.request({
        url,
        method: httpMethod,
        data: body == null ? {} : body,
        header: { 'Content-Type': 'application/json' },
        success: (res) => handleResult(res, attempt, retry, resolve, reject, run),
        fail: () => {
          if (attempt < retry) setTimeout(run, 600)
          else reject(new Error('网络错误，请稍后重试'))
        }
      })
    }
    run()
  })
}

export function request(path, body = {}, method = 'GET', retry = 3) {
  if (hasCloud()) return cloudCall(path, body, method, retry)
  if (getPlatform() === 'toutiao') return containerCall(path, body, method, retry)
  return httpCall(path, body, method, retry)
}

// 初始化云开发（无 cloud 的端自动跳过）
export function initCloud() {
  initPlatformCloud(CLOUD_ENV)
}

// ---------- 本地缓存（离线兜底）----------
const CACHE_KEY = 'account_cache'
export function getCache() {
  return uni.getStorageSync(CACHE_KEY) || null
}
export function setCache(data) {
  uni.setStorageSync(CACHE_KEY, data)
}