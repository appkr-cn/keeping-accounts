// 两端共享的全局状态与数据填充逻辑。
// H5 / 小程序各自在自己的 store 文件里引用本文件的同一份 reactive 单例，不重复定义状态。
import { reactive } from 'vue'
import { defaultMeta } from '@/shared/config.js'

export const store = reactive({
  ready: false,
  loading: false,
  user: null,
  logged: false,
  isMock: true,
  // 数据
  expenses: [],
  incomes: [],
  balances: [],
  initialBalances: [],
  balanceHistory: [],
  creditPayments: [],
  wishes: [],
  stats: { monthExpense: '0.00', monthIncome: '0.00', categoryBreakdown: [], sevenDays: [] },
  // 可编辑字典（分类 / 账户等）
  meta: defaultMeta(),
  // 总余额
  totalBalance: '0.00',
  // 首页与记录页共享的当前月份（YYYY-MM）
  recordsYm: '',
  // 首页跳转记录页时携带的视图与分类（消费后清空）
  recordsView: '',
  recordsCategory: ''
})

export function applyData(d) {
  store.expenses = d.expenses || []
  store.incomes = d.incomes || []
  store.balances = d.balances || []
  store.initialBalances = d.initialBalances || []
  store.balanceHistory = d.balanceHistory || []
  store.creditPayments = d.creditPayments || []
  store.wishes = d.wishes || []
  if (d.stats) store.stats = d.stats
  if (d.meta) store.meta = d.meta
  calcTotal()
}

// 账本是否已有任意数据（支出 / 收入 / 还款 / 愿望）
export function ledgerHasAnyData() {
  return ['expenses', 'incomes', 'creditPayments', 'wishes'].some((k) => (store[k] || []).length > 0)
}

// 账本中是否包含示例数据
export function ledgerHasSampleData() {
  return ['expenses', 'incomes', 'creditPayments', 'wishes'].some((k) => (store[k] || []).some((it) => it && it.isSample))
}

export function calcTotal() {
  // 总余额 = 银行账户合计 + 电子钱包合计（信用卡不参与总余额）
  const meta = store.meta || {}
  const keys = [...(meta.accounts || []), ...(meta.eWallets || [])].map((a) => a && a.key).filter(Boolean)
  const set = new Set(keys)
  let t = 0
  ;(store.balances || []).forEach((b) => {
    if (!keys.length || set.has(b.accountType)) t += Number(b.currentBalance || 0)
  })
  store.totalBalance = t.toFixed(2)
}
