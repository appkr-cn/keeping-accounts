// 业务计算：余额按流水推算、本月收支与分类占比、近 7 天支出。口径与前端保持一致。
export const ACCOUNT_KEYS = ['wechat', 'bank_card', 'bocom_credit', 'cgb_credit']

function pad(n) { return String(n).padStart(2, '0') }

function sortDesc(list, dateField) {
  return [...(list || [])].sort((a, b) => {
    const da = String(a[dateField] || '')
    const db = String(b[dateField] || '')
    if (da !== db) return da < db ? 1 : -1
    const ca = String(a.createdAt || '')
    const cb = String(b.createdAt || '')
    return ca < cb ? 1 : ca > cb ? -1 : 0
  })
}

export function listExpenses(ledger) {
  return sortDesc(ledger.expenses, 'expenseDate')
}
export function listIncomes(ledger) {
  return sortDesc(ledger.incomes, 'incomeDate')
}
export function listCredits(ledger) {
  return sortDesc(ledger.creditPayments, 'payDate')
}
export function listWishes(ledger) {
  return sortDesc(ledger.wishes, 'createdAt')
}
export function listInitialBalances(ledger) {
  return [...(ledger.initialBalances || [])]
}
export function listBalanceHistory(ledger) {
  return sortDesc(ledger.balanceHistory, 'createdAt')
}

// ---------- 余额推算 ----------
// currentBalance = 初始金额 + 累计收入 − 累计支出 − 还款划出(sourceAccount) + 信用卡还款划入(cardType) − 还愿存入(wishes.sourceAccount)
export function computeBalances(expenses, incomes, credits, meta, wishes = [], initialMap = null) {
  const init = initialMap || {}
  const keys = meta
    ? [
        ...(meta.accounts || []).map((a) => a.key),
        ...(meta.eWallets || []).map((a) => a.key),
        ...(meta.creditCards || []).map((c) => c.key)
      ].filter(Boolean)
    : ACCOUNT_KEYS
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
export function getAll(ledger) {
  const meta = ledger.meta || {}
  const expenses = listExpenses(ledger)
  const incomes = listIncomes(ledger)
  const creditPayments = listCredits(ledger)
  const wishes = listWishes(ledger)
  const initialBalances = listInitialBalances(ledger)
  const balanceHistory = listBalanceHistory(ledger)
  const initialMap = Object.fromEntries(initialBalances.map((b) => [b.accountType, Number(b.amount || 0)]))
  return {
    expenses,
    incomes,
    balances: computeBalances(expenses, incomes, creditPayments, meta, wishes, initialMap),
    initialBalances,
    balanceHistory,
    creditPayments,
    wishes,
    stats: computeStats(expenses, incomes, meta)
  }
}