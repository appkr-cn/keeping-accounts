// 业务计算：余额按流水推算、本月收支与分类占比、近 7 天支出。口径对齐小程序云函数与 H5 本地仓储。
import { db, mapExpense, mapIncome, mapCredit, mapWish, metaAccountKeys, getInitialBalances, listInitialBalances, listBalanceHistory } from './db.js'

// 固定账户集合（与前端字典一致；信用卡为负债账户）
export const ACCOUNT_KEYS = ['wechat', 'bank_card', 'bocom_credit', 'cgb_credit']

function pad(n) { return String(n).padStart(2, '0') }

// ---------- 查询 ----------

export function listExpenses() {
  const rows = db.prepare('SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC').all()
  return rows.map(mapExpense)
}
export function listIncomes() {
  const rows = db.prepare('SELECT * FROM incomes ORDER BY income_date DESC, created_at DESC').all()
  return rows.map(mapIncome)
}
export function listCredits() {
  const rows = db.prepare('SELECT * FROM credit_payments ORDER BY pay_date DESC, created_at DESC').all()
  return rows.map(mapCredit)
}
export function listWishes() {
  const rows = db.prepare('SELECT * FROM wishes ORDER BY created_at DESC').all()
  return rows.map(mapWish)
}

// ---------- 余额推算 ----------
// currentBalance = 初始金额 + 累计收入 − 累计支出 − 还款划出(sourceAccount) + 信用卡还款划入(cardType) − 还愿存入(wishes.sourceAccount)
export function computeBalances(expenses, incomes, credits, meta, wishes = [], initialMap = null) {
  const init = initialMap || getInitialBalances()
  const keys = meta ? metaAccountKeys(meta) : ACCOUNT_KEYS
  const agg = Object.fromEntries(keys.map((k) => [k, { expense: 0, income: 0, payOut: 0, payIn: 0, wishOut: 0 }]))
  expenses.forEach((e) => { if (agg[e.accountType]) agg[e.accountType].expense += Number(e.amount || 0) })
  incomes.forEach((i) => { if (agg[i.accountType]) agg[i.accountType].income += Number(i.amount || 0) })
  credits.forEach((p) => {
    if (agg[p.sourceAccount]) agg[p.sourceAccount].payOut += Number(p.amount || 0)
    if (agg[p.cardType]) agg[p.cardType].payIn += Number(p.amount || 0)
  })
  wishes.forEach((w) => {
    if (agg[w.sourceAccount]) agg[w.sourceAccount].wishOut += Number(w.savedAmount || 0)
  })
  return keys.map((k) => {
    const a = agg[k]
    const current = Number(init[k] || 0) + a.income - a.expense - a.payOut + a.payIn - a.wishOut
    return { accountType: k, currentBalance: current.toFixed(2) }
  })
}

// ---------- 统计 ----------
export function computeStats(expenses, incomes, meta) {
  const now = new Date()
  const ym = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
  let monthExpense = 0
  let monthIncome = 0
  const catAgg = {}

  expenses.forEach((e) => {
    if (String(e.expenseDate || '').startsWith(ym)) {
      monthExpense += Number(e.amount || 0)
      const k = e.category || 'other'
      catAgg[k] = (catAgg[k] || 0) + Number(e.amount || 0)
    }
  })
  incomes.forEach((i) => {
    if (String(i.incomeDate || '').startsWith(ym)) monthIncome += Number(i.amount || 0)
  })

  const cats = meta.expenseCategories || []
  const validKeys = new Set(cats.map((c) => c.key))
  const other = cats.find((c) => c.key === 'other')
  // 历史记录引用了已删除分类的金额，兜底并入「其他」
  Object.keys(catAgg).forEach((k) => {
    if (!validKeys.has(k) && other) {
      catAgg.other = (catAgg.other || 0) + catAgg[k]
      delete catAgg[k]
    }
  })

  const categoryBreakdown = cats.filter((c) => catAgg[c.key]).map((c) => ({
    key: c.key,
    name: c.name,
    color: c.color,
    amount: Number(catAgg[c.key].toFixed(2))
  }))

  const sevenDays = []
  for (let i = 6; i >= 0; i -= 1) {
    const dt = new Date(now)
    dt.setDate(now.getDate() - i)
    const ds = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`
    let expense = 0
    expenses.forEach((e) => { if (e.expenseDate === ds) expense += Number(e.amount || 0) })
    sevenDays.push({ date: ds.slice(5), expense: expense.toFixed(2) })
  }

  return {
    monthExpense: monthExpense.toFixed(2),
    monthIncome: monthIncome.toFixed(2),
    categoryBreakdown,
    sevenDays
  }
}

// ---------- 聚合全量（供前端一次性 loadAll） ----------
export function getAll(meta) {
  const expenses = listExpenses()
  const incomes = listIncomes()
  const creditPayments = listCredits()
  const wishes = listWishes()
  const initialBalances = listInitialBalances()
  const balanceHistory = listBalanceHistory()
  return {
    expenses,
    incomes,
    balances: computeBalances(expenses, incomes, creditPayments, meta, wishes),
    initialBalances,
    balanceHistory,
    creditPayments,
    wishes,
    stats: computeStats(expenses, incomes, meta)
  }
}
