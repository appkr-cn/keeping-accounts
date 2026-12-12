// 本地 / 服务器后端数据层：SQLite 落库，单用户本地账本。
// 与小程序云函数按 openid 隔离不同，全栈后端按单一账本读写；数据文件在 server/data/，已被 .gitignore 忽略。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, '..', 'data')
fs.mkdirSync(DATA_DIR, { recursive: true })

const db = new Database(path.join(DATA_DIR, 'accounting.db'))
db.pragma('journal_mode = WAL')

db.exec(`
  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    amount REAL NOT NULL DEFAULT 0,
    category TEXT,
    note TEXT,
    expense_date TEXT,
    account_type TEXT,
    created_at TEXT
  );
  CREATE TABLE IF NOT EXISTS incomes (
    id TEXT PRIMARY KEY,
    amount REAL NOT NULL DEFAULT 0,
    source TEXT,
    note TEXT,
    income_date TEXT,
    account_type TEXT,
    created_at TEXT
  );
  CREATE TABLE IF NOT EXISTS credit_payments (
    id TEXT PRIMARY KEY,
    amount REAL NOT NULL DEFAULT 0,
    card_type TEXT,
    source_account TEXT,
    pay_date TEXT,
    note TEXT,
    created_at TEXT
  );
  CREATE TABLE IF NOT EXISTS wishes (
    id TEXT PRIMARY KEY,
    name TEXT,
    target_amount REAL NOT NULL DEFAULT 0,
    saved_amount REAL NOT NULL DEFAULT 0,
    source_account TEXT,
    created_at TEXT
  );
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`)

// ---------- 工具 ----------

function pad(n) { return String(n).padStart(2, '0') }
function todayStr(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() - offsetDays)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function nowIso() { return new Date().toISOString() }

let seq = 0
function genId() {
  seq += 1
  return `svc_${Date.now().toString(36)}_${seq}_${Math.random().toString(36).slice(2, 6)}`
}

// 默认字典（与前端 shared/config.js 的默认值保持一致，后端自带一份避免跨层引用）
const DEFAULT_META = {
  expenseCategories: [
    { key: 'food', name: '食材', color: '#10b981' },
    { key: 'transport', name: '交通', color: '#3b82f6' },
    { key: 'snack', name: '零食', color: '#f59e0b' },
    { key: 'daily', name: '日用品', color: '#8b5cf6' },
    { key: 'entertainment', name: '娱乐', color: '#ec4899' },
    { key: 'medical', name: '医疗', color: '#ef4444' },
    { key: 'clothes', name: '衣服', color: '#06b6d4' },
    { key: 'electronics', name: '电子产品', color: '#6366f1' },
    { key: 'pet', name: '宠物', color: '#f97316' },
    { key: 'other', name: '其他', color: '#94a3b8' }
  ],
  incomeSources: [
    { key: 'salary', name: '工资' },
    { key: 'refund', name: '退款' },
    { key: 'other', name: '其他' }
  ],
  accounts: [
    { key: 'wechat', name: '微信' },
    { key: 'bank_card', name: '银行卡' }
  ],
  creditCards: [
    { key: 'bocom_credit', name: '交通' },
    { key: 'cgb_credit', name: '广发' }
  ]
}

// 字段映射：DB 行 → 前端对象
export function mapExpense(row) {
  if (!row) return null
  return {
    _id: row.id,
    amount: row.amount,
    category: row.category,
    note: row.note || '',
    expenseDate: row.expense_date,
    accountType: row.account_type,
    createdAt: row.created_at
  }
}
export function mapIncome(row) {
  if (!row) return null
  return {
    _id: row.id,
    amount: row.amount,
    source: row.source,
    note: row.note || '',
    incomeDate: row.income_date,
    accountType: row.account_type,
    createdAt: row.created_at
  }
}
export function mapCredit(row) {
  if (!row) return null
  return {
    _id: row.id,
    amount: row.amount,
    cardType: row.card_type,
    sourceAccount: row.source_account,
    payDate: row.pay_date,
    note: row.note || '',
    createdAt: row.created_at
  }
}
export function mapWish(row) {
  if (!row) return null
  return {
    _id: row.id,
    name: row.name,
    targetAmount: row.target_amount,
    savedAmount: row.saved_amount,
    sourceAccount: row.source_account,
    createdAt: row.created_at
  }
}

// ---------- 字典（meta） ----------

export function getMeta() {
  const meta = JSON.parse(JSON.stringify(DEFAULT_META))
  for (const key of Object.keys(DEFAULT_META)) {
    const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key)
    if (row && Array.isArray(JSON.parse(row.value))) meta[key] = JSON.parse(row.value)
  }
  return meta
}

export function saveGroup(key, list) {
  db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, JSON.stringify(list || []))
  return getMeta()
}

// ---------- 种子（首次启动，无任何流水时写入示例账） ----------

function seedIfEmpty() {
  const hasExpense = db.prepare('SELECT COUNT(*) AS n FROM expenses').get().n
  const hasIncome = db.prepare('SELECT COUNT(*) AS n FROM incomes').get().n
  if (hasExpense > 0 || hasIncome > 0) return

  const t = todayStr(0)
  const t1 = todayStr(-1)
  const t2 = todayStr(-2)
  const insExp = db.prepare('INSERT INTO expenses (id, amount, category, note, expense_date, account_type, created_at) VALUES (?,?,?,?,?,?,?)')
  const insInc = db.prepare('INSERT INTO incomes (id, amount, source, note, income_date, account_type, created_at) VALUES (?,?,?,?,?,?,?)')
  const insWish = db.prepare('INSERT INTO wishes (id, name, target_amount, saved_amount, source_account, created_at) VALUES (?,?,?,?,?,?)')

  ;[
    { amount: 12.5, category: 'food', note: '示例-早餐豆浆油条', accountType: 'wechat', expenseDate: t },
    { amount: 6.0, category: 'snack', note: '示例-便利店饮料', accountType: 'wechat', expenseDate: t },
    { amount: 18.0, category: 'transport', note: '示例-公交地铁', accountType: 'bank_card', expenseDate: t1 },
    { amount: 25.8, category: 'daily', note: '示例-日用品采购', accountType: 'wechat', expenseDate: t2 }
  ].forEach((e) => insExp.run(genId(), e.amount, e.category, e.note, e.expenseDate, e.accountType, nowIso()))

  insInc.run(genId(), 200, 'refund', '示例-商品退款', t1, 'wechat', nowIso())
  insWish.run(genId(), '机械键盘', 600, 200, 'wechat', nowIso())
}

seedIfEmpty()

export { db, genId, todayStr, nowIso }
