// 两端共用的账本统计口径（首页 / 记录页 / 我的页共享）
export function ledgerRecordDays(store) {
  const set = new Set()
  ;(store.expenses || []).forEach((e) => { if (e.expenseDate) set.add(e.expenseDate) })
  ;(store.incomes || []).forEach((it) => { if (it.incomeDate) set.add(it.incomeDate) })
  return set.size
}

export function ledgerRecordCount(store) {
  return (store.expenses || []).length + (store.incomes || []).length
}

export function ledgerSampleCount(store) {
  return ['expenses', 'incomes', 'creditPayments', 'wishes']
    .reduce((n, k) => n + (store[k] || []).filter((it) => it && it.isSample).length, 0)
}