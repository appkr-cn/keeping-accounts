// H5 账本数据层：免登录，数据来自本地后端 API（h5/api/index.h5.js），SQLite 落库。
// 状态单例复用 shared/state.js，不重复定义。
import { store, applyData } from '@/shared/state.js'
import { api, dataApi } from '@/h5/api/index.h5.js'

// H5 不拦截记账
function requireLogin() {
  return true
}

async function loadAll(/* force */) {
  store.loading = true
  try {
    const [d, meta] = await Promise.all([api.getAll(), api.getMeta()])
    d.meta = meta
    applyData(d)
    store.logged = true
    store.user = { nickname: '本地账本' }
    store.isMock = false
  } finally {
    store.loading = false
    store.ready = true
  }
  return store
}

// H5 无登录/退出概念，保留空实现以兼容页面调用
function loginWith(profile) {
  store.user = profile || { nickname: '本地账本' }
  store.logged = true
  return Promise.resolve(store.user)
}

function refreshUser() {
  return Promise.resolve()
}

function logout() {
  store.user = null
  store.logged = false
  return loadAll(true)
}

// 应用启动：账本为空时自动载入示例数据，然后拉取全量
async function bootLoad() {
  try {
    await dataApi.ensureSample()
  } catch (e) {}
  return loadAll()
}

export { store, loadAll, bootLoad, requireLogin, loginWith, refreshUser, logout }
