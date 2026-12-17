// 抖音云账本存储层：按 x-tt-openid 隔离，每个用户一份账本文档。
// 云端使用抖音云「云数据库」（@open-dy/node-server-sdk），本地开发回落到 data/ledgers JSON 文件。
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { dySDK } from '@open-dy/node-server-sdk'
import { DEFAULT_META, META_GROUPS, cloneMeta } from './defaultMeta.js'
import { buildSampleData } from './sampleData.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, '..', 'data', 'ledgers')
export const COLLECTION = process.env.DY_LEDGER_COLLECTION || 'accounting_ledgers'
export const CLOUD_MODE = !!(process.env.CLOUD_ENV || process.env.DY_CLOUD_DB === '1')

let cloudDb = null
function getCloudDb() {
  if (!cloudDb) cloudDb = dySDK.database()
  return cloudDb
}

function pad(n) { return String(n).padStart(2, '0') }
export function todayStr(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() - offsetDays)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export function nowIso() { return new Date().toISOString() }

let seq = 0
export function genId(prefix = 'svc') {
  seq += 1
  return `${prefix}_${Date.now().toString(36)}_${seq}_${Math.random().toString(36).slice(2, 6)}`
}

const LEDGER_ARRAYS = ['expenses', 'incomes', 'creditPayments', 'wishes', 'initialBalances', 'balanceHistory']

function normalizeLedger(raw, openid) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const now = nowIso()
  const ledger = {
    _id: openid,
    profile: {
      nickname: '',
      avatarUrl: '',
      phone: '',
      ...(src.profile && typeof src.profile === 'object' ? src.profile : {}),
      openid
    },
    meta: cloneMeta(src.meta),
    createdAt: src.createdAt || now,
    updatedAt: src.updatedAt || now
  }
  for (const key of LEDGER_ARRAYS) {
    ledger[key] = Array.isArray(src[key]) ? src[key] : []
  }
  return ledger
}

function localFile(openid) {
  const safe = Buffer.from(String(openid || 'local')).toString('base64url')
  return path.join(DATA_DIR, `${safe}.json`)
}

async function readRaw(openid) {
  if (CLOUD_MODE) {
    try {
      const res = await getCloudDb().collection(COLLECTION).doc(openid).get()
      const d = res && res.data
      if (Array.isArray(d)) return d[0] || null
      if (d && typeof d === 'object' && Object.keys(d).length) return d
      return null
    } catch (e) {
      const msg = String((e && (e.errMsg || e.message)) || '')
      if (/not\s*found|not\s*exist|不存在|not exist/i.test(msg)) return null
      throw e
    }
  }
  try {
    const text = await fs.readFile(localFile(openid), 'utf8')
    return JSON.parse(text)
  } catch (e) {
    if (e && e.code === 'ENOENT') return null
    throw e
  }
}

async function writeRaw(openid, ledger) {
  const { _id, ...payload } = ledger
  if (CLOUD_MODE) {
    await getCloudDb().collection(COLLECTION).doc(openid).set(payload)
    return
  }
  await fs.mkdir(DATA_DIR, { recursive: true })
  const file = localFile(openid)
  const tmp = `${file}.tmp`
  await fs.writeFile(tmp, JSON.stringify(payload, null, 2), 'utf8')
  await fs.rename(tmp, file)
}

// 同一用户在同一实例内的读写串行，降低整文档并发覆盖概率
const queues = new Map()
function enqueue(key, task) {
  const prev = queues.get(key) || Promise.resolve()
  const next = prev.then(task, task)
  const marker = next.catch(() => {})
  queues.set(key, marker)
  marker.finally(() => {
    if (queues.get(key) === marker) queues.delete(key)
  })
  return next
}

export async function readLedger(openid) {
  const raw = await readRaw(openid)
  return normalizeLedger(raw, openid)
}

export async function mutateLedger(openid, fn) {
  return enqueue(openid, async () => {
    const raw = await readRaw(openid)
    const existed = !!raw
    const ledger = normalizeLedger(raw, openid)
    const result = await fn(ledger, { existed })
    ledger.updatedAt = nowIso()
    await writeRaw(openid, ledger)
    return result
  })
}

// ---------- 字典 ----------
export function getMetaFrom(ledger) {
  return cloneMeta(ledger && ledger.meta)
}

export function saveGroupInto(ledger, key, list) {
  const next = cloneMeta(ledger.meta)
  next[key] = list || []
  ledger.meta = next
  return getMetaFrom(ledger)
}

// ---------- 示例 / 清空 / 备份 ----------
export function hasAnyData(ledger) {
  return LEDGER_ARRAYS.some((key) => (ledger[key] || []).length > 0)
}

export function loadSampleInto(ledger) {
  const s = buildSampleData()
  ledger.expenses = s.expenses || []
  ledger.incomes = s.incomes || []
  ledger.creditPayments = s.creditPayments || []
  ledger.wishes = s.wishes || []
  ledger.initialBalances = s.initialBalances || []
  ledger.balanceHistory = s.balanceHistory || []
  return true
}

export function ensureSampleInLedger(ledger) {
  if (hasAnyData(ledger)) return false
  return loadSampleInto(ledger)
}

export function clearSampleFrom(ledger) {
  const removed = {}
  for (const key of LEDGER_ARRAYS) {
    const before = ledger[key] || []
    const rest = before.filter((item) => !item || !item.isSample)
    removed[key] = before.length - rest.length
    ledger[key] = rest
  }
  return removed
}

export function clearAllFrom(ledger) {
  const removed = {}
  for (const key of LEDGER_ARRAYS) {
    removed[key] = (ledger[key] || []).length
    ledger[key] = []
  }
  ledger.meta = cloneMeta(DEFAULT_META)
  return removed
}

export function exportBackupFrom(ledger) {
  return {
    app: 'keeping-accounts',
    format: 1,
    exportedAt: nowIso(),
    data: {
      expenses: ledger.expenses || [],
      incomes: ledger.incomes || [],
      creditPayments: ledger.creditPayments || [],
      wishes: ledger.wishes || [],
      initialBalances: ledger.initialBalances || [],
      balanceHistory: ledger.balanceHistory || [],
      meta: getMetaFrom(ledger)
    }
  }
}

export function importBackupInto(ledger, payload) {
  if (!payload || payload.app !== 'keeping-accounts' || !payload.data || typeof payload.data !== 'object') {
    throw new Error('备份文件格式不正确')
  }
  const d = payload.data || {}
  const arr = (v) => (Array.isArray(v) ? v : [])
  const now = nowIso()
  const expenses = arr(d.expenses).map((e) => ({
    _id: String(e._id || e.id || genId('exp')),
    amount: Number(e.amount || 0),
    category: e.category || '',
    note: e.note || '',
    expenseDate: e.expenseDate || '',
    accountType: e.accountType || '',
    createdAt: e.createdAt || now,
    isSample: !!e.isSample
  }))
  const incomes = arr(d.incomes).map((e) => ({
    _id: String(e._id || e.id || genId('inc')),
    amount: Number(e.amount || 0),
    source: e.source || '',
    note: e.note || '',
    incomeDate: e.incomeDate || '',
    accountType: e.accountType || '',
    createdAt: e.createdAt || now,
    isSample: !!e.isSample
  }))
  const creditPayments = arr(d.creditPayments).map((e) => ({
    _id: String(e._id || e.id || genId('pay')),
    amount: Number(e.amount || 0),
    cardType: e.cardType || '',
    sourceAccount: e.sourceAccount || '',
    payDate: e.payDate || '',
    note: e.note || '',
    createdAt: e.createdAt || now,
    isSample: !!e.isSample
  }))
  const wishes = arr(d.wishes).map((e) => ({
    _id: String(e._id || e.id || genId('wish')),
    name: e.name || '',
    targetAmount: Number(e.targetAmount || 0),
    savedAmount: Number(e.savedAmount || 0),
    savedCount: Number(e.savedCount || 0),
    sourceAccount: e.sourceAccount || '',
    createdAt: e.createdAt || now,
    isSample: !!e.isSample
  }))
  const initialBalances = arr(d.initialBalances).map((e) => ({
    accountType: String(e.accountType || ''),
    amount: Number(e.amount || 0),
    balanceDate: e.balanceDate || '',
    createdAt: e.createdAt || now,
    updatedAt: e.updatedAt || now,
    isSample: !!e.isSample
  }))
  const balanceHistory = arr(d.balanceHistory).map((e) => ({
    _id: String(e._id || e.id || genId('hist')),
    accountType: String(e.accountType || ''),
    kind: e.kind || 'update',
    amount: Number(e.amount || 0),
    initialAmount: Number(e.initialAmount || 0),
    createdAt: e.createdAt || now,
    isSample: !!e.isSample
  }))
  ledger.expenses = expenses
  ledger.incomes = incomes
  ledger.creditPayments = creditPayments
  ledger.wishes = wishes
  ledger.initialBalances = initialBalances
  ledger.balanceHistory = balanceHistory
  if (d.meta && typeof d.meta === 'object') ledger.meta = cloneMeta(d.meta)
  return {
    expenses: expenses.length,
    incomes: incomes.length,
    creditPayments: creditPayments.length,
    wishes: wishes.length,
    initialBalances: initialBalances.length,
    balanceHistory: balanceHistory.length
  }
}

// ---------- 用户资料 ----------
export async function loginUser(openid) {
  return mutateLedger(openid, (ledger, ctx) => {
    let loadedSample = false
    if (!hasAnyData(ledger)) loadedSample = loadSampleInto(ledger)
    if (!ledger.profile.nickname) ledger.profile.nickname = '抖音用户'
    return { openid, profile: ledger.profile, isNew: !ctx.existed, loadedSample }
  })
}

export async function updateProfile(openid, data) {
  const b = data || {}
  return mutateLedger(openid, (ledger) => {
    if (typeof b.nickname === 'string') ledger.profile.nickname = b.nickname.trim().slice(0, 30) || '抖音用户'
    if (typeof b.avatarUrl === 'string') ledger.profile.avatarUrl = b.avatarUrl.trim().slice(0, 500)
    return ledger.profile
  })
}

export async function bindPhone(openid, phone) {
  return mutateLedger(openid, (ledger) => {
    ledger.profile.phone = phone
    return ledger.profile
  })
}

export { DEFAULT_META, META_GROUPS }