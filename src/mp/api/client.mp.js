// 小程序网络层：微信走云函数，抖音等无云开发环境走 HTTP API；带重试与本地缓存
import { CLOUD_ENV, FN_NAME, MP_HTTP_BASE } from '@/shared/config.js'
import { getPlatformApi, hasCloud, initPlatformCloud } from '@/mp/platform.mp.js'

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

// 将云函数风格路由转换为自有 HTTP 服务（H5 server）REST 路由，供抖音等端复用
export function translateHttpRoute(path, method) {
  const m = path.match(/^\/api\/(expenses|incomes|wishes|credit-payments)\/([^/]+)\/(update|delete)$/)
  if (m) {
    return { path: `/api/${m[1]}/${m[2]}`, method: m[3] === 'delete' ? 'DELETE' : 'PUT' }
  }
  if (path === '/api/sample' && method === 'POST') return { path: '/api/sample/load', method: 'POST' }
  return { path, method }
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
        success: (res) => {
          const r = res.data || {}
          const okStatus = res.statusCode >= 200 && res.statusCode < 300
          if (okStatus && r.ok !== false && !r.error) resolve({ ok: true, ...r })
          else if (attempt < retry) setTimeout(run, 500)
          else reject(new Error(r.error || r.message || `请求失败 ${res.statusCode}`))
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

export function request(path, body = {}, method = 'GET', retry = 3) {
  return hasCloud() ? cloudCall(path, body, method, retry) : httpCall(path, body, method, retry)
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