// 小程序 API 出口：统一从端内模块再导出，页面 import 路径保持不变
export { request, initCloud, getCache, setCache } from '@/mp/api/client.mp.js'
export { allApi, expenseApi, incomeApi, balanceApi, creditApi, wishApi, dataApi } from '@/mp/api/business.mp.js'
export { getUser, setUser, isLoggedIn, clearUser, userApi, fetchPublicMock, ocrApi } from '@/mp/api/user.mp.js'
export { metaApi } from '@/mp/meta/index.mp.js'