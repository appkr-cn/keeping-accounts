// 小程序平台适配：屏蔽微信 / 抖音底层 API 差异
const root = typeof globalThis !== 'undefined' ? globalThis : {}

export function getPlatformApi() {
  if (root.wx) return root.wx
  if (root.tt) return root.tt
  return typeof uni !== 'undefined' ? uni : root
}

export function getPlatform() {
  if (root.wx && !root.tt) return 'weixin'
  if (root.tt) return 'toutiao'
  return 'mini'
}

export function getPlatformName() {
  return getPlatform() === 'toutiao' ? '抖音' : '微信'
}

export function hasCloud() {
  const api = getPlatformApi()
  return !!(api && api.cloud && typeof api.cloud.callFunction === 'function')
}

// 云开发初始化（仅微信等支持 cloud 的端）
let inited = false
export function initPlatformCloud(env) {
  if (inited) return
  const api = getPlatformApi()
  if (api && api.cloud && typeof api.cloud.init === 'function') {
    api.cloud.init({ env, traceUser: true })
    inited = true
  }
}

// 胶囊按钮布局：微信使用 menuButton，抖音端不支持时回退默认导航高度
export function getMenuButtonRect() {
  const api = getPlatformApi()
  try {
    if (api && typeof api.getMenuButtonBoundingClientRect === 'function') {
      return api.getMenuButtonBoundingClientRect() || null
    }
    if (typeof uni !== 'undefined' && typeof uni.getMenuButtonBoundingClientRect === 'function') {
      return uni.getMenuButtonBoundingClientRect() || null
    }
  } catch (e) {}
  return null
}