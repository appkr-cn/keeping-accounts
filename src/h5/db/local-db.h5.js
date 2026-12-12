// H5 本地账本仓储：数据持久化到 uni storage（H5 即 localStorage），不依赖云函数与登录态。
// 与小程序端云端数据完全隔离：使用独立存储键 account_local_db，不读写 account_cache / account_user。
import { metaDb } from '@/h5/db/meta-db.h5.js'

const DB_KEY = 'account_local_db'

function pad(n) {
  return String(n).padStart(2, '0')
}

function todayStr(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() - offsetDays)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function nowIso() {
  return new Date().toISOString()
}

let seq = 0
function genId() {
  seq += 1
  return `local_${Date.now().toString(36)}_${seq}_${Math.random().toString(36).slice(2, 6)}`
}

// 首次打开的示例账（日期基于今天动态生成，保证本月收支与近 7 天有数据）
function seedData() {
  const d = todayStr(0)
  const d1 = todayStr(-1)
  const d2 = todayStr(-2)
  return {
    expenses: [
      { amount: 12.5, category: 'food', note: '示例-早餐豆浆油条', accountType: 'wechat', expenseDate: d },
      { amount: 6.0, category: 'snack', note: '示例-便利店饮料', accountType: 'wechat', expenseDate: d },
      { amount: 18.0, category: 'transport', note: '示例-公交地铁', accountType: 'bank_card', expenseDate: d1 },
      { amount: 25.8, category: 'daily', note: '示例-日用品采购', accountType: 'wechat', expenseDate: d2 }
    ],
    incomes: [
      { amount: 200, source: 'refund', note: '示例-商品退款', accountType: 'wechat', incomeDate: d1 }
    ],
    balances: [
      { accountType: 'wechat' },
      { accountType: 'bank_card' },
      { accountType: 'bocom_credit' },
      { accountType: 'cgb_credit' }
    ],
    creditPayments: [],
    wishes: [
      { name: '机械键盘', targetAmount: 600, savedAmount: 200 }
    ]
  }
}

function read() {
  try {
    const raw = uni.getStorageSync(DB_KEY)
    if (raw && typeof raw === 'object') return raw
  } catch (e) {
    // 忽略读取异常，回落到播种
  }
  return null
}

function write(db) {
  uni.setStorageSync(DB_KEY, db)
}

function load() {
  let db = read()
  if (!db) {
    db = seedData()
    db._seeded = true
    write(db)
  }
  return db
}

// 余额按流水推算：累计收入 − 累计支出 − 还款划出 + 信用卡还款划入（负债）
function computeBalances(db) {
  const agg = {}
  db.balances.forEach((b) => { agg[b.accountType] = { expense: 0, income: 0, payOut: 0, payIn: 0 } })
  db.expenses.forEach((e) => { if (agg[e.accountType]) agg[e.accountType].expense += Number(e.amount || 0) })
  db.incomes.forEach((i) => { if (agg[i.accountType]) agg[i.accountType].income += Number(i.amount || 0) })
  db.creditPayments.forEach((p) => {
    if (agg[p.sourceAccount]) agg[p.sourceAccount].payOut += Number(p.amount || 0)
    if (agg[p.cardType]) agg[p.cardType].payIn += Number(p.amount || 0)
  })
  return db.balances.map((b) => {
    const a = agg[b.accountType] || { expense: 0, income: 0, payOut: 0, payIn: 0 }
    const current = a.income - a.expense - a.payOut + a.payIn
    return { accountType: b.accountType, currentBalance: current.toFixed(2) }
  })
}

// 统计：本月收支、支出分类占比、近 7 天支出
function computeStats(db, meta) {
  const now = new Date()
  const ym = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
  let monthExpense = 0
  let monthIncome = 0
  const catAgg = {}

  db.expenses.forEach((e) => {
    if (String(e.expenseDate || '').startsWith(ym)) {
      monthExpense += Number(e.amount || 0)
      const k = e.category || 'other'
      catAgg[k] = (catAgg[k] || 0) + Number(e.amount || 0)
    }
  })
  db.incomes.forEach((i) => {
    if (String(i.incomeDate || '').startsWith(ym)) {
      monthIncome += Number(i.amount || 0)
    }
  })

  const cats = meta.expenseCategories || []
  const validKeys = new Set(cats.map((c) => c.key))
  // 历史记录中引用了已删除分类的金额，兜底并入「其他」，避免金额丢失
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
    db.expenses.forEach((e) => {
      if (e.expenseDate === ds) expense += Number(e.amount || 0)
    })
    sevenDays.push({ date: ds.slice(5), expense: expense.toFixed(2) })
  }

  return {
    monthExpense: monthExpense.toFixed(2),
    monthIncome: monthIncome.toFixed(2),
    categoryBreakdown,
    sevenDays
  }
}

function findIndex(list, id) {
  return list.findIndex((x) => x._id === id)
}

export const localDb = {
  // 读取全部数据 + 统计，结构对齐现有云端返回
  getAll() {
    const db = load()
    const meta = metaDb.getMeta()
    return Promise.resolve({
      expenses: db.expenses,
      incomes: db.incomes,
      balances: computeBalances(db),
      creditPayments: db.creditPayments,
      wishes: db.wishes,
      stats: computeStats(db, meta)
    })
  },

  // ---------- 支出 ----------
  listExpenses() {
    return Promise.resolve({ items: load().expenses })
  },
  addExpense(payload) {
    const db = load()
    const rec = { _id: genId(), createdAt: nowIso(), ...payload }
    db.expenses.unshift(rec)
    write(db)
    return Promise.resolve({ items: db.expenses })
  },
  updateExpense(id, payload) {
    const db = load()
    const r = db.expenses[findIndex(db.expenses, id)]
    if (r) Object.assign(r, payload)
    write(db)
    return Promise.resolve()
  },
  removeExpense(id) {
    const db = load()
    db.expenses = db.expenses.filter((x) => x._id !== id)
    write(db)
    return Promise.resolve()
  },

  // ---------- 收入 ----------
  listIncomes() {
    return Promise.resolve({ items: load().incomes })
  },
  addIncome(payload) {
    const db = load()
    const rec = { _id: genId(), createdAt: nowIso(), ...payload }
    db.incomes.unshift(rec)
    write(db)
    return Promise.resolve({ items: db.incomes })
  },
  updateIncome(id, payload) {
    const db = load()
    const r = db.incomes[findIndex(db.incomes, id)]
    if (r) Object.assign(r, payload)
    write(db)
    return Promise.resolve()
  },
  removeIncome(id) {
    const db = load()
    db.incomes = db.incomes.filter((x) => x._id !== id)
    write(db)
    return Promise.resolve()
  },

  // ---------- 信用卡还款 ----------
  listCredit() {
    return Promise.resolve({ items: load().creditPayments })
  },
  addCredit(payload) {
    const db = load()
    const rec = { _id: genId(), createdAt: nowIso(), ...payload }
    db.creditPayments.unshift(rec)
    write(db)
    return Promise.resolve({ items: db.creditPayments })
  },
  removeCredit(id) {
    const db = load()
    db.creditPayments = db.creditPayments.filter((x) => x._id !== id)
    write(db)
    return Promise.resolve()
  },

  // ---------- 愿望 ----------
  listTargets() {
    return Promise.resolve({ items: load().wishes })
  },
  addTarget(payload, amount) {
    const db = load()
    const rec = { _id: genId(), createdAt: nowIso(), ...payload }
    db.wishes.unshift(rec)
    write(db)
    return Promise.resolve({ items: db.wishes })
  },
  updateTarget(id, fields, amount) {
    const db = load()
    const r = db.wishes[findIndex(db.wishes, id)]
    if (r) Object.assign(r, fields)
    write(db)
    return Promise.resolve()
  },
  removeTarget(id) {
    const db = load()
    db.wishes = db.wishes.filter((x) => x._id !== id)
    write(db)
    return Promise.resolve()
  }
}
