// 小程序云端账本数据层：登录态 + 云函数 + 公共 mock，网络失败用本地缓存兜底。
// 状态单例复用 shared/state.js，不重复定义。
import { store, applyData } from '@/shared/state.js'
import {
  expenseApi, incomeApi, balanceApi, creditApi, wishApi,
  userApi, fetchPublicMock, getUser, setUser, clearUser, isLoggedIn,
  getCache, setCache
} from '@/mp/api/index.mp.js'
import { metaApi } from '@/mp/meta/index.mp.js'

// 从云端拉取全部数据
async function loadCloud() {
  const [exp, inc, bal, credit, wishes, stats] = await Promise.all([
    expenseApi.list(),
    incomeApi.list(),
    balanceApi.list(),
    creditApi.list(),
    wishApi.list(),
    expenseApi.stats()
  ])
  const d = {
    expenses: exp.items || [],
    incomes: inc.items || [],
    balances: bal.items || [],
    creditPayments: credit.items || [],
    wishes: wishes.items || [],
    stats: {
      monthExpense: stats.monthExpense,
      monthIncome: stats.monthIncome,
      categoryBreakdown: stats.categoryBreakdown || [],
      sevenDays: stats.sevenDays || []
    }
  }
  applyData(d)
  setCache({ ...d, _t: Date.now() })
  store.isMock = false
  return d
}

// 未登录：拉取公共测试 mock
async function loadMock() {
  const m = await fetchPublicMock()
  const d = {
    expenses: m.expenses || [],
    incomes: m.incomes || [],
    balances: m.balances || [],
    creditPayments: m.creditPayments || [],
    wishes: m.wishes || [],
    stats: m.stats || { monthExpense: '0.00', monthIncome: '0.00', categoryBreakdown: [], sevenDays: [] }
  }
  applyData(d)
  store.isMock = true
  return d
}

// 首次/统一加载：登录走云端（失败重试在 api 层），未登录走 mock；无网时用缓存
export async function loadAllMp(force = false) {
  store.user = getUser()
  store.logged = isLoggedIn()
  store.loading = true
  try {
    store.meta = await metaApi.getMeta()
    if (store.logged) {
      await loadCloud()
    } else {
      await loadMock()
    }
  } catch (e) {
    // 网络失败：用本地缓存兜底
    const c = getCache()
    if (c && !force) {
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

// 登录：记录用户并拉取云端
export async function loginWithMp(profile) {
  const u = { ...(getUser() || {}), ...profile }
  setUser(u)
  store.user = u
  store.logged = true
  await loadCloud()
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
