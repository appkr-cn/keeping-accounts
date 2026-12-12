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
  creditPayments: [],
  wishes: [],
  stats: { monthExpense: '0.00', monthIncome: '0.00', categoryBreakdown: [], sevenDays: [] },
  // 可编辑字典（分类 / 账户等）
  meta: defaultMeta(),
  // 总余额
  totalBalance: '0.00'
})

export function applyData(d) {
  store.expenses = d.expenses || []
  store.incomes = d.incomes || []
  store.balances = d.balances || []
  store.creditPayments = d.creditPayments || []
  store.wishes = d.wishes || []
  if (d.stats) store.stats = d.stats
  if (d.meta) store.meta = d.meta
  calcTotal()
}

export function calcTotal() {
  // 总余额 = 各账户 currentBalance 之和（信用卡为负债，正常计入）
  let t = 0
  ;(store.balances || []).forEach((b) => { t += Number(b.currentBalance || 0) })
  store.totalBalance = t.toFixed(2)
}
