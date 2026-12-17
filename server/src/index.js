// 抖音云后端入口：Express 提供 /api 业务接口 + 方舟 OCR 代理。
// 数据按抖音云注入的 x-tt-openid 隔离，存储使用抖音云「云数据库」（本地开发回落到 JSON 文件）。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import {
  CLOUD_MODE, readLedger, mutateLedger, getMetaFrom, saveGroupInto,
  hasAnyData, loadSampleInto, ensureSampleInLedger, clearSampleFrom, clearAllFrom,
  exportBackupFrom, importBackupInto, loginUser, updateProfile, bindPhone,
  genId, nowIso, todayStr
} from './store.js'
import { getAll, listExpenses, listIncomes, listCredits, listWishes, computeBalances } from './services.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..', '..')
const DIST_DIR = process.env.DIST_DIR || path.join(ROOT, 'client', 'dist')
const PORT = Number(process.env.PORT || (CLOUD_MODE ? 8000 : 3102))

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const wrap = (fn) => (req, res) => {
  Promise.resolve(fn(req, res)).catch((e) => {
    if (res.headersSent) return
    res.status(e.status || 500).json({ error: e.message || '服务器错误' })
  })
}

const app = express()
app.use(cors())
app.use(express.json({ limit: '8mb' }))

// 健康检查无需登录态，方便抖音云控制台/外网探活
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, storage: CLOUD_MODE ? 'douyin-cloud-db' : 'local-json' })
})

// 抖音云 callContainer 会注入 x-tt-openid；云端缺失时拒绝访问
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next()
  const openid = String(req.headers['x-tt-openid'] || '').trim()
  if (!openid) {
    if (CLOUD_MODE) return res.status(401).json({ error: '未获取到抖音用户身份，请在抖音小程序内登录后重试' })
    req.openid = 'local'
    return next()
  }
  req.openid = openid
  next()
})

// ---------- 用户 ----------
app.get('/api/user/login', wrap(async (req, res) => {
  const result = await loginUser(req.openid)
  res.json({ ok: true, ...result })
}))

app.get('/api/user/profile', wrap(async (req, res) => {
  const ledger = await readLedger(req.openid)
  res.json({ ok: true, profile: ledger.profile })
}))

app.post('/api/user/register', wrap(async (req, res) => {
  const profile = await updateProfile(req.openid, req.body || {})
  res.json({ ok: true, profile })
}))

app.post('/api/user/bind-phone', wrap(async (req, res) => {
  const phone = String((req.body && req.body.phone) || '').trim()
  if (!/^1\d{10}$/.test(phone)) throw new HttpError(400, '请输入正确的 11 位手机号')
  const profile = await bindPhone(req.openid, phone)
  res.json({ ok: true, phone, profile })
}))

// ---------- 字典 ----------
app.get('/api/meta', wrap(async (req, res) => {
  const ledger = await readLedger(req.openid)
  res.json(getMetaFrom(ledger))
}))

app.post('/api/meta/:group', wrap(async (req, res) => {
  const group = req.params.group
  const allowed = ['expenseCategories', 'incomeSources', 'accounts', 'eWallets', 'creditCards']
  if (!allowed.includes(group)) throw new HttpError(400, '非法字典分组')
  const list = Array.isArray(req.body && req.body.list) ? req.body.list : []
  const meta = await mutateLedger(req.openid, (ledger) => saveGroupInto(ledger, group, list))
  res.json(meta)
}))

// ---------- 全量聚合 ----------
app.get('/api/all', wrap(async (req, res) => {
  const ledger = await readLedger(req.openid)
  res.json(getAll(ledger))
}))

// 手动校准当前余额：仅银行账户与电子钱包可设，反推对应初始金额；信用卡只由支出/还款联动
app.put('/api/balances/:accountType', wrap(async (req, res) => {
  const key = req.params.accountType
  const target = Number(req.body && req.body.balance)
  if (!Number.isFinite(target)) throw new HttpError(400, '请输入有效金额')
  const out = await mutateLedger(req.openid, (ledger) => {
    const meta = getMetaFrom(ledger)
    const editable = [...(meta.accounts || []), ...(meta.eWallets || [])].some((a) => a.key === key)
    if (!editable) {
      const isCredit = (meta.creditCards || []).some((c) => c.key === key)
      throw new HttpError(isCredit ? 403 : 404, isCredit ? '信用卡余额只通过支出和还款联动' : '账户不存在')
    }
    const initialMap = Object.fromEntries((ledger.initialBalances || []).map((b) => [b.accountType, Number(b.amount || 0)]))
    const flowList = computeBalances(listExpenses(ledger), listIncomes(ledger), listCredits(ledger), meta, listWishes(ledger), initialMap)
    const flow = Number((flowList.find((b) => b.accountType === key) || {}).currentBalance || 0)
    const initial = Math.round((target - flow) * 100) / 100
    const date = todayStr(0)
    const now = nowIso()
    const init = (ledger.initialBalances || []).find((b) => b.accountType === key)
    if (init) {
      init.amount = initial
      init.balanceDate = date
      init.updatedAt = now
      init.isSample = false
    } else {
      ledger.initialBalances.push({ accountType: key, amount: initial, balanceDate: date, createdAt: now, updatedAt: now, isSample: false })
    }
    const history = { _id: genId('hist'), accountType: key, kind: 'update', amount: target, initialAmount: initial, createdAt: now, isSample: false }
    ledger.balanceHistory.push(history)
    return { ok: true, accountType: key, balance: target, initialBalance: initial, history }
  })
  res.json(out)
}))

// ---------- 账单数据管理：备份 / 导入 / 示例 / 清空 ----------
app.get('/api/backup', wrap(async (req, res) => {
  const ledger = await readLedger(req.openid)
  res.json(exportBackupFrom(ledger))
}))

app.post('/api/import', wrap(async (req, res) => {
  const counts = await mutateLedger(req.openid, (ledger) => importBackupInto(ledger, req.body))
  res.json({ ok: true, counts })
}))

app.post('/api/sample/ensure', wrap(async (req, res) => {
  const loaded = await mutateLedger(req.openid, (ledger) => ensureSampleInLedger(ledger))
  res.json({ ok: true, loaded })
}))

app.post('/api/sample/load', wrap(async (req, res) => {
  const loaded = await mutateLedger(req.openid, (ledger) => {
    if (hasAnyData(ledger)) throw new HttpError(409, '已有数据时不可载入示例')
    loadSampleInto(ledger)
    return true
  })
  res.json({ ok: true, loaded })
}))

app.delete('/api/sample', wrap(async (req, res) => {
  const removed = await mutateLedger(req.openid, (ledger) => clearSampleFrom(ledger))
  res.json({ ok: true, removed })
}))

app.delete('/api/all', wrap(async (req, res) => {
  const removed = await mutateLedger(req.openid, (ledger) => clearAllFrom(ledger))
  res.json({ ok: true, removed })
}))

// ---------- 支出 ----------
app.get('/api/expenses', wrap(async (req, res) => {
  const ledger = await readLedger(req.openid)
  res.json({ items: listExpenses(ledger) })
}))

app.post('/api/expenses', wrap(async (req, res) => {
  const b = req.body || {}
  const item = await mutateLedger(req.openid, (ledger) => {
    const row = {
      _id: genId('exp'),
      amount: Number(b.amount || 0),
      category: b.category || '',
      note: b.note || '',
      expenseDate: b.expenseDate || '',
      accountType: b.accountType || '',
      createdAt: nowIso(),
      isSample: false
    }
    ledger.expenses.push(row)
    return row
  })
  res.json({ ok: true, item })
}))

app.put('/api/expenses/:id', wrap(async (req, res) => {
  const b = req.body || {}
  await mutateLedger(req.openid, (ledger) => {
    const r = ledger.expenses.find((x) => x._id === req.params.id)
    if (!r) throw new HttpError(404, '记录不存在')
    r.amount = Number(b.amount || 0)
    r.category = b.category || ''
    r.note = b.note || ''
    r.expenseDate = b.expenseDate || ''
    r.accountType = b.accountType || ''
  })
  res.json({ ok: true })
}))

app.delete('/api/expenses/:id', wrap(async (req, res) => {
  await mutateLedger(req.openid, (ledger) => {
    ledger.expenses = ledger.expenses.filter((x) => x._id !== req.params.id)
  })
  res.json({ ok: true })
}))

// ---------- 收入 ----------
app.get('/api/incomes', wrap(async (req, res) => {
  const ledger = await readLedger(req.openid)
  res.json({ items: listIncomes(ledger) })
}))

app.post('/api/incomes', wrap(async (req, res) => {
  const b = req.body || {}
  const item = await mutateLedger(req.openid, (ledger) => {
    const row = {
      _id: genId('inc'),
      amount: Number(b.amount || 0),
      source: b.source || '',
      note: b.note || '',
      incomeDate: b.incomeDate || '',
      accountType: b.accountType || '',
      createdAt: nowIso(),
      isSample: false
    }
    ledger.incomes.push(row)
    return row
  })
  res.json({ ok: true, item })
}))

app.put('/api/incomes/:id', wrap(async (req, res) => {
  const b = req.body || {}
  await mutateLedger(req.openid, (ledger) => {
    const r = ledger.incomes.find((x) => x._id === req.params.id)
    if (!r) throw new HttpError(404, '记录不存在')
    r.amount = Number(b.amount || 0)
    r.source = b.source || ''
    r.note = b.note || ''
    r.incomeDate = b.incomeDate || ''
    r.accountType = b.accountType || ''
  })
  res.json({ ok: true })
}))

app.delete('/api/incomes/:id', wrap(async (req, res) => {
  await mutateLedger(req.openid, (ledger) => {
    ledger.incomes = ledger.incomes.filter((x) => x._id !== req.params.id)
  })
  res.json({ ok: true })
}))

// ---------- 信用卡还款 ----------
app.get('/api/credit-payments', wrap(async (req, res) => {
  const ledger = await readLedger(req.openid)
  res.json({ items: listCredits(ledger) })
}))

app.post('/api/credit-payments', wrap(async (req, res) => {
  const b = req.body || {}
  const item = await mutateLedger(req.openid, (ledger) => {
    const row = {
      _id: genId('pay'),
      amount: Number(b.amount || 0),
      cardType: b.cardType || '',
      sourceAccount: b.sourceAccount || '',
      payDate: b.payDate || '',
      note: b.note || '',
      createdAt: nowIso(),
      isSample: false
    }
    ledger.creditPayments.push(row)
    return row
  })
  res.json({ ok: true, item })
}))

app.delete('/api/credit-payments/:id', wrap(async (req, res) => {
  await mutateLedger(req.openid, (ledger) => {
    ledger.creditPayments = ledger.creditPayments.filter((x) => x._id !== req.params.id)
  })
  res.json({ ok: true })
}))

// ---------- 愿望 ----------
app.get('/api/wishes', wrap(async (req, res) => {
  const ledger = await readLedger(req.openid)
  res.json({ items: listWishes(ledger) })
}))

app.post('/api/wishes', wrap(async (req, res) => {
  const b = req.body || {}
  const item = await mutateLedger(req.openid, (ledger) => {
    const row = {
      _id: genId('wish'),
      name: b.name || '',
      targetAmount: Number(b.targetAmount || 0),
      savedAmount: Number(b.savedAmount || 0),
      savedCount: Number(b.savedCount || 0),
      sourceAccount: b.sourceAccount || '',
      createdAt: nowIso(),
      isSample: false
    }
    ledger.wishes.push(row)
    return row
  })
  res.json({ ok: true, item })
}))

app.put('/api/wishes/:id', wrap(async (req, res) => {
  const b = req.body || {}
  await mutateLedger(req.openid, (ledger) => {
    const r = ledger.wishes.find((x) => x._id === req.params.id)
    if (!r) throw new HttpError(404, '愿望不存在')
    r.name = b.name || r.name
    r.targetAmount = Number(b.targetAmount != null ? b.targetAmount : r.targetAmount)
    r.savedAmount = Number(b.savedAmount != null ? b.savedAmount : r.savedAmount)
    r.savedCount = Number(b.savedCount != null ? b.savedCount : r.savedCount)
    r.sourceAccount = b.sourceAccount || r.sourceAccount
  })
  res.json({ ok: true })
}))

app.delete('/api/wishes/:id', wrap(async (req, res) => {
  await mutateLedger(req.openid, (ledger) => {
    ledger.wishes = ledger.wishes.filter((x) => x._id !== req.params.id)
  })
  res.json({ ok: true })
}))

// ---------- 方舟 OCR 代理 ----------
function buildOcrPrompt(meta) {
  const cats = (meta.expenseCategories || []).map((x) => `${x.key}=${x.name}`).join('、')
  const accs = [...(meta.accounts || []), ...(meta.eWallets || []), ...(meta.creditCards || [])]
    .map((x) => `${x.key}=${x.name}`).join('、')
  return [
    '你是记账截图识别助手。识别这张支付/账单截图【最上面第一笔】交易，提取记账信息。',
    '严格只输出一个 JSON 对象，不要 markdown 代码块、不要任何解释文字，格式：',
    '{"type":"expense","amount":"9.50","note":"商户名或商品名","accountType":"wechat","category":"food"}',
    '字段说明：',
    'type：支出 expense 或收入 income（退款/收款/工资为 income）',
    'amount：实际支付或收入金额，数字字符串，只保留数字不要货币符号',
    'note：收款方/商户名称或主要商品名（如 天天便利、烧鸡），只保留名称，去掉支付方式等描述，没有则空字符串',
    `accountType：只能从以下账户 key 中选择一个，按截图中的支付方式/卡名匹配名称，无法判断默认 wechat：${accs || 'wechat=微信钱包'}`,
    `category：只能从以下支出分类 key 中选择一个，按商户/商品语义匹配名称，无法判断默认 other：${cats || 'other=其他'}`,
    '若截图有多笔账单，只取最上面第一笔；若不是支付/账单页面，返回 {"type":"expense","amount":"","note":"","accountType":"wechat","category":""}'
  ].join('\n')
}

app.post('/api/ocr', wrap(async (req, res) => {
  const apiKey = process.env.ARK_API_KEY || ''
  const model = process.env.ARK_MODEL || ''
  if (!apiKey) return res.status(503).json({ error: '未配置 ARK_API_KEY：请在抖音云服务环境变量中填入方舟 API Key' })
  if (!req.body || !req.body.image) return res.status(400).json({ error: '缺少图片数据' })

  const ledger = await readLedger(req.openid)
  const meta = getMetaFrom(ledger)
  const arkPayload = {
    model,
    messages: [{
      role: 'user',
      content: [
        { type: 'image_url', image_url: { url: req.body.image } },
        { type: 'text', text: buildOcrPrompt(meta) }
      ]
    }],
    temperature: 0.1,
    max_tokens: 300,
    thinking: { type: 'disabled' }
  }

  try {
    const arkRes = await fetch('https://ark.cn-beijing.volces.com/api/v3/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey
      },
      body: JSON.stringify(arkPayload)
    })
    const raw = await arkRes.text()
    res.status(arkRes.status || 200)
    res.setHeader('Content-Type', 'application/json')
    res.end(raw)
  } catch (e) {
    res.status(502).json({ error: '方舟接口网络错误' })
  }
}))

// ---------- 静态托管（仅本地可选，云端只提供 API） ----------
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR))
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`[keeping-accounts] backend listening on http://0.0.0.0:${PORT} (${CLOUD_MODE ? 'douyin-cloud-db' : 'local-json'})`)
})