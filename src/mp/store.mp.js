// 小程序账本数据层：登录态 + 云端接口 + 公共示例，网络失败用本地缓存兜底。
// 状态单例复用 shared/state.js，不重复定义；页面不直接关心微信 / 抖音差异。
import { store, applyData } from '@/shared/state.js'
import {
  allApi, userApi, fetchPublicMock,
  getUser, setUser, clearUser, isLoggedIn, getCache, setCache
} from '@/mp/api/index.mp.js'
import { metaApi } from '@/mp/meta/index.mp.js'
import { getPlatform } from '@/mp/platform.mp.js'
import { defaultMeta } from '@/shared/config.js'

const emptyStats = () => ({ monthExpense: '0.00', monthIncome: '0.00', categoryBreakdown: [], sevenDays: [] })

// 本地开发阶段默认登录：仅保留在本地工作区，不提交、不推送；正式上线前删除本段
const DEV_AUTO_LOGIN = true
const DEV_USER = { openid: 'local-dev', nickname: '本地开发', avatar: '' }
let devAutoLoginDone = false

function ensureDevLogin() {
  if (!DEV_AUTO_LOGIN || devAutoLoginDone) return
  devAutoLoginDone = true
  if (!isLoggedIn()) setUser({ ...DEV_USER })
}

function normalizeData(m) {
  return {
    expenses: m.expenses || [],
    incomes: m.incomes || [],
    balances: m.balances || [],
    initialBalances: m.initialBalances || [],
    balanceHistory: m.balanceHistory || [],
    creditPayments: m.creditPayments || [],
    wishes: m.wishes || [],
    stats: m.stats || emptyStats(),
    meta: m.meta || store.meta || defaultMeta()
  }
}

// 从云端拉取全部数据（/api/all 聚合接口，与 H5 同一数据口径）
async function loadCloud() {
  const r = await allApi.get()
  const d = normalizeData(r)
  applyData(d)
  setCache({ ...d, _t: Date.now() })
  store.isMock = false
  return d
}

// 未登录：拉取公共示例数据
async function loadMock() {
  const m = await fetchPublicMock()
  const d = normalizeData({ ...m, meta: store.meta || defaultMeta() })
  applyData(d)
  setCache({ ...d, _t: Date.now() })
  store.isMock = true
  return d
}

export async function loadAllMp(/* force */) {
  ensureDevLogin()
  store.user = getUser()
  store.logged = isLoggedIn()
  store.loading = true
  try {
    // 抖音未登录示例直接用默认字典，避免等接口超时
    if (!store.logged && getPlatform() === 'toutiao') store.meta = defaultMeta()
    else store.meta = await metaApi.getMeta()
    if (store.logged) await loadCloud()
    else await loadMock()
  } catch (e) {
    const c = getCache()
    if (c) {
      applyData(c)
      store.isMock = !store.logged
    }
    console.error('加载失败', e)
  } finally {
    store.loading = false
    store.ready = true
  }
  return store
}

export async function loginWithMp(profile) {
  const u = { ...(getUser() || {}), ...profile }
  setUser(u)
  store.user = u
  store.logged = true
  try {
    await loadCloud()
  } catch (e) {
    // 抖音云服务未就绪或网络异常时保留登录态，先用本机示例兜底展示
    console.warn('同步账本失败，暂用本地示例', e)
    await loadMock().catch(() => {})
  }
  return u
}

export async function refreshUserMp() {
  try {
    const r = await userApi.profile()
    if (r.profile) {
      const u = { ...(getUser() || {}), ...r.profile, openid: (getUser() || {}).openid }
      setUser(u)
      store.user = u
    }
  } catch (e) {}
}

export function logoutMp() {
  clearUser()
  store.user = null
  store.logged = false
  loadAllMp()
}

export function requireLoginMp() {
  if (!store.logged) {
    uni.showToast({ icon: 'none', title: '请先登录后再记一笔' })
    return false
  }
  return true
}

export { store, loadAllMp as loadAll, loginWithMp as loginWith, refreshUserMp as refreshUser, logoutMp as logout, requireLoginMp as requireLogin }