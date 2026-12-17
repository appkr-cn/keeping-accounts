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
    created_at TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS incomes (
    id TEXT PRIMARY KEY,
    amount REAL NOT NULL DEFAULT 0,
    source TEXT,
    note TEXT,
    income_date TEXT,
    account_type TEXT,
    created_at TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS credit_payments (
    id TEXT PRIMARY KEY,
    amount REAL NOT NULL DEFAULT 0,
    card_type TEXT,
    source_account TEXT,
    pay_date TEXT,
    note TEXT,
    created_at TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS wishes (
    id TEXT PRIMARY KEY,
    name TEXT,
    target_amount REAL NOT NULL DEFAULT 0,
    saved_amount REAL NOT NULL DEFAULT 0,
    saved_count INTEGER NOT NULL DEFAULT 0,
    source_account TEXT,
    created_at TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS initial_balances (
    account_type TEXT PRIMARY KEY,
    amount REAL NOT NULL DEFAULT 0,
    balance_date TEXT,
    created_at TEXT,
    updated_at TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS balance_history (
    id TEXT PRIMARY KEY,
    account_type TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'update',
    amount REAL NOT NULL DEFAULT 0,
    initial_amount REAL NOT NULL DEFAULT 0,
    created_at TEXT,
    is_sample INTEGER NOT NULL DEFAULT 0
  );
`)

// 迁移：为已有初始金额账户补一条历史记录（每个账户仅补一次）
db.exec(`
  INSERT OR IGNORE INTO balance_history (id, account_type, kind, amount, initial_amount, created_at, is_sample)
  SELECT 'init-' || b.account_type, b.account_type, 'initial', b.amount, b.amount,
         CASE WHEN b.balance_date IS NOT NULL AND b.balance_date <> '' THEN b.balance_date || 'T00:00:00+08:00'
              ELSE COALESCE(b.created_at, datetime('now')) END,
         b.is_sample
  FROM initial_balances b
  WHERE NOT EXISTS (
    SELECT 1 FROM balance_history h WHERE h.account_type = b.account_type AND h.kind = 'initial'
  )
`)

// 迁移：wishes 表补 saved_count（已存笔数），历史愿望若已有存款金额则回填 1 笔
const wishCols = db.prepare('PRAGMA table_info(wishes)').all().map((c) => c.name)
if (!wishCols.includes('saved_count')) {
  db.exec('ALTER TABLE wishes ADD COLUMN saved_count INTEGER NOT NULL DEFAULT 0')
  db.exec('UPDATE wishes SET saved_count = 1 WHERE saved_amount > 0 AND saved_count = 0')
}

// 迁移：四张业务表补 is_sample（示例数据标记 1，用户手动添加为 0）
for (const table of ['expenses', 'incomes', 'credit_payments', 'wishes', 'initial_balances', 'balance_history']) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name)
  if (!cols.includes('is_sample')) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN is_sample INTEGER NOT NULL DEFAULT 0`)
  }
}
// 历史示例数据回填标记（旧版种子写入的「示例-」前缀流水与机械键盘愿望）
db.exec("UPDATE expenses SET is_sample = 1 WHERE is_sample = 0 AND note LIKE '示例-%'")
db.exec("UPDATE incomes SET is_sample = 1 WHERE is_sample = 0 AND note LIKE '示例-%'")
db.exec("UPDATE wishes SET is_sample = 1 WHERE is_sample = 0 AND name = '机械键盘' AND target_amount = 600 AND saved_amount = 200 AND saved_count = 1")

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
    { key: 'dining', name: '餐饮', color: '#14b8a6' },
    { key: 'rent', name: '房租', color: '#a855f7' },
    { key: 'utility', name: '水电燃气', color: '#eab308' },
    { key: 'telecom', name: '通讯', color: '#0ea5e9' },
    { key: 'study', name: '学习', color: '#22c55e' },
    { key: 'sport', name: '运动健身', color: '#f43f5e' },
    { key: 'travel', name: '旅行', color: '#fb923c' },
    { key: 'gift', name: '人情送礼', color: '#e11d48' },
    { key: 'insurance', name: '保险', color: '#64748b' },
    { key: 'other', name: '其他', color: '#94a3b8' }
  ],
  incomeSources: [
    { key: 'salary', name: '工资' },
    { key: 'bonus', name: '奖金' },
    { key: 'parttime', name: '兼职' },
    { key: 'invest', name: '理财收益' },
    { key: 'redpacket', name: '红包' },
    { key: 'reimburse', name: '报销' },
    { key: 'refund', name: '退款' },
    { key: 'interest', name: '利息' },
    { key: 'other', name: '其他' }
  ],
  accounts: [
    { key: 'bank_card', name: '银行卡' },
    { key: 'cmb', name: '招商银行' },
    { key: 'ccb', name: '建设银行' },
    { key: 'icbc', name: '工商银行' }
  ],
  eWallets: [
    { key: 'wechat', name: '微信' },
    { key: 'alipay', name: '支付宝' },
    { key: 'unionpay', name: '云闪付' },
    { key: 'ecny', name: '数字人民币' }
  ],
  creditCards: [
    { key: 'bocom_credit', name: '交通' },
    { key: 'cgb_credit', name: '广发' },
    { key: 'cmb_credit', name: '招商' },
    { key: 'citic_credit', name: '中信' },
    { key: 'pingan_credit', name: '平安' }
  ]
}

// 全部账户 key（银行账户 + 电子钱包 + 信用卡）
export function metaAccountKeys(meta) {
  const m = meta || DEFAULT_META
  return [
    ...(m.accounts || []).map((a) => a.key),
    ...(m.eWallets || []).map((a) => a.key),
    ...(m.creditCards || []).map((c) => c.key)
  ].filter(Boolean)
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
    createdAt: row.created_at,
    isSample: !!row.is_sample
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
    createdAt: row.created_at,
    isSample: !!row.is_sample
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
    createdAt: row.created_at,
    isSample: !!row.is_sample
  }
}
export function mapWish(row) {
  if (!row) return null
  return {
    _id: row.id,
    name: row.name,
    targetAmount: row.target_amount,
    savedAmount: row.saved_amount,
    savedCount: Number(row.saved_count || 0),
    sourceAccount: row.source_account,
    createdAt: row.created_at,
    isSample: !!row.is_sample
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

// ---------- 初始金额 ----------
export function getInitialBalances() {
  const map = {}
  db.prepare('SELECT account_type, amount FROM initial_balances').all().forEach((r) => {
    map[r.account_type] = Number(r.amount || 0)
  })
  return map
}

export function listInitialBalances() {
  return db.prepare('SELECT * FROM initial_balances').all().map((r) => ({
    accountType: r.account_type,
    amount: Number(r.amount || 0),
    balanceDate: r.balance_date || '',
    isSample: !!r.is_sample
  }))
}

export function setInitialBalance(accountType, amount, balanceDate, isSample = 0) {
  const now = nowIso()
  db.prepare(`INSERT INTO initial_balances (account_type, amount, balance_date, created_at, updated_at, is_sample)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(account_type) DO UPDATE SET amount = excluded.amount, updated_at = excluded.updated_at, is_sample = excluded.is_sample`)
    .run(accountType, Number(amount || 0), balanceDate || todayStr(0), now, now, isSample ? 1 : 0)
}

// ---------- 余额修改历史（仅追加，不覆盖） ----------
function mapBalanceHistory(row) {
  if (!row) return null
  return {
    _id: row.id,
    accountType: row.account_type,
    kind: row.kind,
    amount: Number(row.amount || 0),
    initialAmount: Number(row.initial_amount || 0),
    createdAt: row.created_at || '',
    isSample: !!row.is_sample
  }
}

export function listBalanceHistory(accountType = '') {
  const rows = accountType
    ? db.prepare('SELECT * FROM balance_history WHERE account_type = ? ORDER BY created_at DESC, rowid DESC').all(accountType)
    : db.prepare('SELECT * FROM balance_history ORDER BY created_at DESC, rowid DESC').all()
  return rows.map(mapBalanceHistory)
}

export function addBalanceHistory(accountType, kind, amount, initialAmount, createdAt, isSample = 0) {
  const id = genId()
  db.prepare('INSERT INTO balance_history (id, account_type, kind, amount, initial_amount, created_at, is_sample) VALUES (?,?,?,?,?,?,?)')
    .run(id, accountType, kind || 'update', Number(amount || 0), Number(initialAmount || 0), createdAt || nowIso(), isSample ? 1 : 0)
  return mapBalanceHistory(db.prepare('SELECT * FROM balance_history WHERE id = ?').get(id))
}

// ---------- 示例数据 ----------


export function hasAnyData() {
  for (const table of ['expenses', 'incomes', 'credit_payments', 'wishes', 'initial_balances', 'balance_history']) {
    if (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n > 0) return true
  }
  return false
}

// 载入示例账（带 is_sample=1 标记）
export function loadSample() {
  const d = (n) => todayStr(-n)
  const monthDay = (offset, day) => {
    const base = new Date()
    const dt = new Date(base.getFullYear(), base.getMonth() + offset, day)
    const mm = String(dt.getMonth() + 1).padStart(2, '0')
    const dd = String(dt.getDate()).padStart(2, '0')
    return `${dt.getFullYear()}-${mm}-${dd}`
  }
  const cur = (day) => monthDay(0, day)
  const prev = (day) => monthDay(-1, day)
  const insExp = db.prepare('INSERT INTO expenses (id, amount, category, note, expense_date, account_type, created_at, is_sample) VALUES (?,?,?,?,?,?,?,1)')
  const insInc = db.prepare('INSERT INTO incomes (id, amount, source, note, income_date, account_type, created_at, is_sample) VALUES (?,?,?,?,?,?,?,1)')
  const insCredit = db.prepare('INSERT INTO credit_payments (id, amount, card_type, source_account, pay_date, note, created_at, is_sample) VALUES (?,?,?,?,?,?,?,1)')
  const insWish = db.prepare('INSERT INTO wishes (id, name, target_amount, saved_amount, saved_count, source_account, created_at, is_sample) VALUES (?,?,?,?,?,?,?,1)')
  const insInit = db.prepare(`INSERT INTO initial_balances (account_type, amount, balance_date, created_at, updated_at, is_sample)
    VALUES (?,?,?,?,?,1)
    ON CONFLICT(account_type) DO UPDATE SET amount=excluded.amount, balance_date=excluded.balance_date, updated_at=excluded.updated_at, is_sample=1`)

  const expenses = [
    // 食材
    { amount: 12.5, category: 'food', note: '早餐豆浆油条', accountType: 'wechat', expenseDate: d(0) },
    { amount: 38.6, category: 'food', note: '超市买菜', accountType: 'wechat', expenseDate: d(0) },
    { amount: 22.0, category: 'food', note: '午餐黄焖鸡', accountType: 'wechat', expenseDate: d(1) },
    { amount: 15.8, category: 'food', note: '水果苹果香蕉', accountType: 'bank_card', expenseDate: d(2) },
    { amount: 46.0, category: 'food', note: '晚餐火锅食材', accountType: 'wechat', expenseDate: d(4) },
    // 交通
    { amount: 4.0, category: 'transport', note: '公交地铁', accountType: 'wechat', expenseDate: d(1) },
    { amount: 18.0, category: 'transport', note: '公交地铁', accountType: 'bank_card', expenseDate: d(3) },
    { amount: 26.0, category: 'transport', note: '打车回家', accountType: 'wechat', expenseDate: d(5) },
    // 零食
    { amount: 6.0, category: 'snack', note: '便利店饮料', accountType: 'wechat', expenseDate: d(0) },
    { amount: 19.9, category: 'snack', note: '奶茶一杯', accountType: 'wechat', expenseDate: d(2) },
    { amount: 28.5, category: 'snack', note: '坚果零食大礼包', accountType: 'wechat', expenseDate: d(6) },
    // 日用品
    { amount: 25.8, category: 'daily', note: '纸巾洗衣液', accountType: 'wechat', expenseDate: d(2) },
    { amount: 32.0, category: 'daily', note: '洗发水沐浴露', accountType: 'bank_card', expenseDate: d(5) },
    { amount: 15.0, category: 'daily', note: '垃圾袋电池', accountType: 'wechat', expenseDate: d(8) },
    // 娱乐
    { amount: 45.0, category: 'entertainment', note: '电影票一张', accountType: 'wechat', expenseDate: d(3) },
    { amount: 30.0, category: 'entertainment', note: '视频会员月卡', accountType: 'wechat', expenseDate: d(6) },
    { amount: 68.0, category: 'entertainment', note: 'KTV唱歌', accountType: 'wechat', expenseDate: d(9) },
    // 医疗
    { amount: 36.5, category: 'medical', note: '感冒药', accountType: 'wechat', expenseDate: d(4) },
    { amount: 120.0, category: 'medical', note: '口腔门诊挂号', accountType: 'bank_card', expenseDate: d(10) },
    // 衣服
    { amount: 159.0, category: 'clothes', note: '纯棉T恤', accountType: 'bank_card', expenseDate: d(7) },
    { amount: 49.0, category: 'clothes', note: '袜子两双', accountType: 'wechat', expenseDate: d(9) },
    // 电子产品
    { amount: 89.0, category: 'electronics', note: '手机充电器', accountType: 'bank_card', expenseDate: d(8) },
    { amount: 29.9, category: 'electronics', note: '数据线一条', accountType: 'wechat', expenseDate: d(11) },
    // 宠物
    { amount: 45.0, category: 'pet', note: '猫粮猫砂', accountType: 'wechat', expenseDate: d(6) },
    { amount: 18.0, category: 'pet', note: '宠物小零食', accountType: 'wechat', expenseDate: d(12) },
    // 其他
    { amount: 20.0, category: 'other', note: '理发', accountType: 'wechat', expenseDate: d(10) },
    // 新增分类示例
    { amount: 32.0, category: 'dining', note: '外卖午餐', accountType: 'alipay', expenseDate: d(0) },
    { amount: 88.0, category: 'dining', note: '朋友聚餐', accountType: 'wechat', expenseDate: d(4) },
    { amount: 1500.0, category: 'rent', note: '本月房租', accountType: 'bank_card', expenseDate: d(3) },
    { amount: 126.5, category: 'utility', note: '电费水费', accountType: 'alipay', expenseDate: d(6) },
    { amount: 39.0, category: 'telecom', note: '手机话费充值', accountType: 'wechat', expenseDate: d(5) },
    { amount: 59.0, category: 'study', note: '买书两本', accountType: 'wechat', expenseDate: d(7) },
    { amount: 120.0, category: 'sport', note: '健身房月卡', accountType: 'cmb', expenseDate: d(9) },
    { amount: 260.0, category: 'travel', note: '周末周边游车票', accountType: 'bank_card', expenseDate: d(11) },
    { amount: 200.0, category: 'gift', note: '朋友生日礼物', accountType: 'wechat', expenseDate: d(12) },
    { amount: 180.0, category: 'insurance', note: '百万医疗险月缴', accountType: 'cmb', expenseDate: d(8) },
    // 12 月补充流水
    { amount: 15.0, category: 'food', note: '早餐包子豆浆', accountType: 'wechat', expenseDate: cur(1) },
    { amount: 28.5, category: 'daily', note: '超市抽纸洗衣袋', accountType: 'alipay', expenseDate: cur(1) },
    { amount: 35.0, category: 'dining', note: '工作午餐', accountType: 'alipay', expenseDate: cur(2) },
    { amount: 20.0, category: 'transport', note: '地铁公交通勤', accountType: 'bank_card', expenseDate: cur(3) },
    { amount: 66.8, category: 'food', note: '周末买菜', accountType: 'bank_card', expenseDate: cur(4) },
    { amount: 399.0, category: 'electronics', note: '蓝牙耳机', accountType: 'bocom_credit', expenseDate: cur(6) },
    { amount: 168.0, category: 'dining', note: '同事聚餐', accountType: 'cmb_credit', expenseDate: cur(9) },
    // 11 月补充流水
    { amount: 45.8, category: 'food', note: '超市买菜', accountType: 'wechat', expenseDate: prev(2) },
    { amount: 22.0, category: 'transport', note: '地铁公交', accountType: 'alipay', expenseDate: prev(3) },
    { amount: 1500.0, category: 'rent', note: '11月房租', accountType: 'bank_card', expenseDate: prev(5) },
    { amount: 108.6, category: 'utility', note: '水电燃气', accountType: 'alipay', expenseDate: prev(6) },
    { amount: 76.0, category: 'dining', note: '朋友聚餐', accountType: 'wechat', expenseDate: prev(8) },
    { amount: 18.9, category: 'snack', note: '奶茶一杯', accountType: 'wechat', expenseDate: prev(9) },
    { amount: 39.0, category: 'telecom', note: '话费充值', accountType: 'wechat', expenseDate: prev(10) },
    { amount: 299.0, category: 'clothes', note: '双十一运动鞋', accountType: 'cgb_credit', expenseDate: prev(11) },
    { amount: 58.0, category: 'daily', note: '纸巾囤货', accountType: 'wechat', expenseDate: prev(12) },
    { amount: 45.0, category: 'entertainment', note: '电影票', accountType: 'wechat', expenseDate: prev(13) },
    { amount: 68.0, category: 'study', note: '买书两本', accountType: 'wechat', expenseDate: prev(14) },
    { amount: 360.0, category: 'travel', note: '周边游车票', accountType: 'bank_card', expenseDate: prev(15) },
    { amount: 99.0, category: 'sport', note: '羽毛球拍', accountType: 'cmb', expenseDate: prev(16) },
    { amount: 88.0, category: 'pet', note: '猫粮猫砂', accountType: 'wechat', expenseDate: prev(17) },
    { amount: 42.5, category: 'medical', note: '感冒药', accountType: 'wechat', expenseDate: prev(19) },
    { amount: 199.0, category: 'electronics', note: '移动电源', accountType: 'bocom_credit', expenseDate: prev(20) },
    { amount: 150.0, category: 'gift', note: '家人礼物', accountType: 'wechat', expenseDate: prev(21) },
    { amount: 180.0, category: 'insurance', note: '医疗保险', accountType: 'cmb', expenseDate: prev(22) },
    { amount: 26.8, category: 'food', note: '水果', accountType: 'wechat', expenseDate: prev(23) },
    { amount: 32.0, category: 'snack', note: '坚果零食', accountType: 'wechat', expenseDate: prev(24) },
    { amount: 58.0, category: 'entertainment', note: 'KTV', accountType: 'alipay', expenseDate: prev(25) },
    { amount: 89.0, category: 'clothes', note: '针织毛衣', accountType: 'bank_card', expenseDate: prev(26) },
    { amount: 18.0, category: 'transport', note: '打车回家', accountType: 'alipay', expenseDate: prev(27) },
    { amount: 39.9, category: 'daily', note: '日用品补充', accountType: 'alipay', expenseDate: prev(28) },
    { amount: 25.0, category: 'other', note: '理发', accountType: 'wechat', expenseDate: prev(29) },
    { amount: 61.0, category: 'food', note: '火锅食材', accountType: 'bank_card', expenseDate: prev(30) }
  ]
  const incomes = [
    { amount: 200, source: 'refund', note: '商品退款', accountType: 'wechat', incomeDate: d(1) },
    { amount: 5000, source: 'salary', note: '本月工资', accountType: 'bank_card', incomeDate: d(5) },
    { amount: 688, source: 'redpacket', note: '生日红包', accountType: 'wechat', incomeDate: d(7) },
    { amount: 300, source: 'parttime', note: '周末兼职', accountType: 'wechat', incomeDate: d(11) },
    { amount: 800, source: 'bonus', note: '季度绩效奖金', accountType: 'cmb', incomeDate: d(4) },
    { amount: 126.5, source: 'reimburse', note: '差旅报销', accountType: 'alipay', incomeDate: d(6) },
    { amount: 36.8, source: 'invest', note: '货币基金收益', accountType: 'alipay', incomeDate: d(8) },
    { amount: 12.6, source: 'interest', note: '活期利息', accountType: 'bank_card', incomeDate: d(10) },
    { amount: 120.0, source: 'other', note: '闲置转卖', accountType: 'alipay', incomeDate: cur(3) },
    { amount: 5200.0, source: 'salary', note: '11月工资', accountType: 'bank_card', incomeDate: prev(10) },
    { amount: 260.0, source: 'parttime', note: '周末兼职', accountType: 'wechat', incomeDate: prev(15) },
    { amount: 89.0, source: 'refund', note: '退货退款', accountType: 'alipay', incomeDate: prev(20) },
    { amount: 100.0, source: 'redpacket', note: '亲友红包', accountType: 'wechat', incomeDate: prev(26) }
  ]
  const wishes = [
    { name: '机械键盘', targetAmount: 600, savedAmount: 200, savedCount: 1, sourceAccount: 'wechat' },
    { name: '云南旅行基金', targetAmount: 5000, savedAmount: 1200, savedCount: 3, sourceAccount: 'bank_card' },
    { name: '降噪耳机', targetAmount: 1500, savedAmount: 450, savedCount: 2, sourceAccount: 'wechat' },
    { name: '拍立得相机', targetAmount: 899, savedAmount: 300, savedCount: 2, sourceAccount: 'alipay' }
  ]

  const run = db.transaction(() => {
    expenses.forEach((e) => insExp.run(genId(), e.amount, e.category, '示例-' + e.note, e.expenseDate, e.accountType, nowIso()))
    incomes.forEach((e) => insInc.run(genId(), e.amount, e.source, '示例-' + e.note, e.incomeDate, e.accountType, nowIso()))
    insCredit.run(genId(), 800, 'bocom_credit', 'bank_card', d(3), '示例-交通信用卡还款', nowIso())
    insCredit.run(genId(), 100, 'cmb_credit', 'alipay', cur(16), '示例-招行信用卡部分还款', nowIso())
    insCredit.run(genId(), 200, 'cgb_credit', 'bank_card', prev(25), '示例-广发信用卡还款', nowIso())
    wishes.forEach((w) => insWish.run(genId(), w.name, w.targetAmount, w.savedAmount, w.savedCount, w.sourceAccount, nowIso()))
    const initialBalances = [
      ['bank_card', 12000], ['cmb', 8500], ['ccb', 3000], ['icbc', 1500],
      ['wechat', 800], ['alipay', 1200], ['unionpay', 300], ['ecny', 200],
      ['bocom_credit', 0], ['cgb_credit', 0], ['cmb_credit', 0], ['citic_credit', 0], ['pingan_credit', 0]
    ]
    const initDate = monthDay(-1, 1)
    const now = nowIso()
    initialBalances.forEach(([key, amount]) => {
      insInit.run(key, amount, initDate, now, now)
      addBalanceHistory(key, 'initial', amount, amount, `${initDate}T00:00:00+08:00`, 1)
    })
  })
  run()
}

// 应用启动兜底：只在账本完全为空时载入示例
export function ensureSample() {
  if (hasAnyData()) return false
  loadSample()
  return true
}

// 清空示例：只删除 is_sample=1 的记录，不动用户手动添加的数据
export function clearSample() {
  const removed = {}
  const run = db.transaction(() => {
    for (const table of ['expenses', 'incomes', 'credit_payments', 'wishes', 'initial_balances', 'balance_history']) {
      removed[table] = db.prepare(`DELETE FROM ${table} WHERE is_sample = 1`).run().changes
    }
  })
  run()
  return removed
}

// 清空全部：删除全部业务数据，并把分类/账户字典恢复默认
export function clearAll() {
  const removed = {}
  const run = db.transaction(() => {
    for (const table of ['expenses', 'incomes', 'credit_payments', 'wishes', 'initial_balances', 'balance_history']) {
      removed[table] = db.prepare(`DELETE FROM ${table}`).run().changes
    }
    db.prepare('DELETE FROM meta').run()
  })
  run()
  return removed
}

// ---------- 备份 / 导入 ----------

export function exportBackup() {
  const rows = (table) => db.prepare(`SELECT * FROM ${table}`).all()
  const data = {
    expenses: rows('expenses').map(mapExpense),
    incomes: rows('incomes').map(mapIncome),
    creditPayments: rows('credit_payments').map(mapCredit),
    wishes: rows('wishes').map(mapWish),
    initialBalances: listInitialBalances(),
    balanceHistory: listBalanceHistory(),
    meta: getMeta()
  }
  return { app: 'keeping-accounts', format: 1, exportedAt: nowIso(), data }
}

export function importBackup(payload) {
  if (!payload || payload.app !== 'keeping-accounts' || !payload.data || typeof payload.data !== 'object') {
    throw new Error('备份文件格式不正确')
  }
  const d = payload.data
  const expenses = Array.isArray(d.expenses) ? d.expenses : []
  const incomes = Array.isArray(d.incomes) ? d.incomes : []
  const creditPayments = Array.isArray(d.creditPayments) ? d.creditPayments : []
  const wishes = Array.isArray(d.wishes) ? d.wishes : []
  const initialBalances = Array.isArray(d.initialBalances) ? d.initialBalances : []
  const balanceHistory = Array.isArray(d.balanceHistory) ? d.balanceHistory : []

  const insExp = db.prepare('INSERT INTO expenses (id, amount, category, note, expense_date, account_type, created_at, is_sample) VALUES (?,?,?,?,?,?,?,?)')
  const insInc = db.prepare('INSERT INTO incomes (id, amount, source, note, income_date, account_type, created_at, is_sample) VALUES (?,?,?,?,?,?,?,?)')
  const insCredit = db.prepare('INSERT INTO credit_payments (id, amount, card_type, source_account, pay_date, note, created_at, is_sample) VALUES (?,?,?,?,?,?,?,?)')
  const insWish = db.prepare('INSERT INTO wishes (id, name, target_amount, saved_amount, saved_count, source_account, created_at, is_sample) VALUES (?,?,?,?,?,?,?,?)')
  const insMeta = db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
  const insInit = db.prepare('INSERT INTO initial_balances (account_type, amount, balance_date, created_at, updated_at, is_sample) VALUES (?,?,?,?,?,?) ON CONFLICT(account_type) DO UPDATE SET amount=excluded.amount, balance_date=excluded.balance_date, updated_at=excluded.updated_at, is_sample=excluded.is_sample')
  const insHistory = db.prepare('INSERT INTO balance_history (id, account_type, kind, amount, initial_amount, created_at, is_sample) VALUES (?,?,?,?,?,?,?)')

  const run = db.transaction(() => {
    for (const table of ['expenses', 'incomes', 'credit_payments', 'wishes', 'initial_balances', 'balance_history', 'meta']) {
      db.prepare(`DELETE FROM ${table}`).run()
    }
    expenses.forEach((e) => insExp.run(String(e._id || e.id || genId()), Number(e.amount || 0), e.category || '', e.note || '', e.expenseDate || '', e.accountType || '', e.createdAt || nowIso(), e.isSample ? 1 : 0))
    incomes.forEach((e) => insInc.run(String(e._id || e.id || genId()), Number(e.amount || 0), e.source || '', e.note || '', e.incomeDate || '', e.accountType || '', e.createdAt || nowIso(), e.isSample ? 1 : 0))
    creditPayments.forEach((e) => insCredit.run(String(e._id || e.id || genId()), Number(e.amount || 0), e.cardType || '', e.sourceAccount || '', e.payDate || '', e.note || '', e.createdAt || nowIso(), e.isSample ? 1 : 0))
    wishes.forEach((e) => insWish.run(String(e._id || e.id || genId()), e.name || '', Number(e.targetAmount || 0), Number(e.savedAmount || 0), Number(e.savedCount || 0), e.sourceAccount || '', e.createdAt || nowIso(), e.isSample ? 1 : 0))
    initialBalances.forEach((e) => insInit.run(String(e.accountType || ''), Number(e.amount || 0), e.balanceDate || '', nowIso(), nowIso(), e.isSample ? 1 : 0))
    balanceHistory.forEach((e) => insHistory.run(String(e._id || e.id || genId()), String(e.accountType || ''), e.kind || 'update', Number(e.amount || 0), Number(e.initialAmount || 0), e.createdAt || nowIso(), e.isSample ? 1 : 0))
    if (d.meta && typeof d.meta === 'object') {
      for (const key of ['expenseCategories', 'incomeSources', 'accounts', 'eWallets', 'creditCards']) {
        if (Array.isArray(d.meta[key])) insMeta.run(key, JSON.stringify(d.meta[key]))
      }
    }
  })
  run()
  return {
    expenses: expenses.length,
    incomes: incomes.length,
    creditPayments: creditPayments.length,
    wishes: wishes.length,
    initialBalances: initialBalances.length,
    balanceHistory: balanceHistory.length
  }
}

export { db, genId, todayStr, nowIso }