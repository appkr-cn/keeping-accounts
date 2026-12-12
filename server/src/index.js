// 记账全栈后端入口：express 提供 /api 业务接口 + 方舟 OCR 代理，并托管 H5 构建产物（dist/build/h5）。
// 生产：node server/src/index.js；开发：前端 dev server 把 /api 代理到本服务。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import { db, genId, nowIso, getMeta, saveGroup, mapExpense, mapIncome, mapCredit, mapWish } from './db.js'
import { getAll, listExpenses, listIncomes, listCredits, listWishes } from './services.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..', '..')
// 服务器约定：前端产物在 client/dist（ship 原子替换）；本机开发可用 DIST_DIR 覆盖到 dist/build/h5。
const DIST_DIR = process.env.DIST_DIR || path.join(ROOT, 'client', 'dist')
const PORT = Number(process.env.PORT || 3102)

const app = express()
app.use(cors())
app.use(express.json({ limit: '8mb' }))

// ---------- 字典 ----------
app.get('/api/meta', (_req, res) => {
  res.json(getMeta())
})

app.post('/api/meta/:group', (req, res) => {
  const group = req.params.group
  const allowed = ['expenseCategories', 'incomeSources', 'accounts', 'creditCards']
  if (!allowed.includes(group)) return res.status(400).json({ error: '非法字典分组' })
  res.json(saveGroup(group, Array.isArray(req.body.list) ? req.body.list : []))
})

// ---------- 全量聚合 ----------
app.get('/api/all', (_req, res) => {
  res.json(getAll(getMeta()))
})

// ---------- 支出 ----------
app.get('/api/expenses', (_req, res) => res.json({ items: listExpenses() }))
app.post('/api/expenses', (req, res) => {
  const b = req.body || {}
  const id = genId()
  db.prepare('INSERT INTO expenses (id, amount, category, note, expense_date, account_type, created_at) VALUES (?,?,?,?,?,?,?)')
    .run(id, Number(b.amount || 0), b.category || '', b.note || '', b.expenseDate || '', b.accountType || '', nowIso())
  res.json({ ok: true, item: mapExpense(db.prepare('SELECT * FROM expenses WHERE id = ?').get(id)) })
})
app.put('/api/expenses/:id', (req, res) => {
  const b = req.body || {}
  const r = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.id)
  if (!r) return res.status(404).json({ error: '记录不存在' })
  db.prepare('UPDATE expenses SET amount=?, category=?, note=?, expense_date=?, account_type=? WHERE id=?')
    .run(Number(b.amount || 0), b.category || '', b.note || '', b.expenseDate || '', b.accountType || '', req.params.id)
  res.json({ ok: true })
})
app.delete('/api/expenses/:id', (req, res) => {
  db.prepare('DELETE FROM expenses WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

// ---------- 收入 ----------
app.get('/api/incomes', (_req, res) => res.json({ items: listIncomes() }))
app.post('/api/incomes', (req, res) => {
  const b = req.body || {}
  const id = genId()
  db.prepare('INSERT INTO incomes (id, amount, source, note, income_date, account_type, created_at) VALUES (?,?,?,?,?,?,?)')
    .run(id, Number(b.amount || 0), b.source || '', b.note || '', b.incomeDate || '', b.accountType || '', nowIso())
  res.json({ ok: true, item: mapIncome(db.prepare('SELECT * FROM incomes WHERE id = ?').get(id)) })
})
app.put('/api/incomes/:id', (req, res) => {
  const b = req.body || {}
  const r = db.prepare('SELECT * FROM incomes WHERE id = ?').get(req.params.id)
  if (!r) return res.status(404).json({ error: '记录不存在' })
  db.prepare('UPDATE incomes SET amount=?, source=?, note=?, income_date=?, account_type=? WHERE id=?')
    .run(Number(b.amount || 0), b.source || '', b.note || '', b.incomeDate || '', b.accountType || '', req.params.id)
  res.json({ ok: true })
})
app.delete('/api/incomes/:id', (req, res) => {
  db.prepare('DELETE FROM incomes WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

// ---------- 信用卡还款 ----------
app.get('/api/credit-payments', (_req, res) => res.json({ items: listCredits() }))
app.post('/api/credit-payments', (req, res) => {
  const b = req.body || {}
  const id = genId()
  db.prepare('INSERT INTO credit_payments (id, amount, card_type, source_account, pay_date, note, created_at) VALUES (?,?,?,?,?,?,?)')
    .run(id, Number(b.amount || 0), b.cardType || '', b.sourceAccount || '', b.payDate || '', b.note || '', nowIso())
  res.json({ ok: true, item: mapCredit(db.prepare('SELECT * FROM credit_payments WHERE id = ?').get(id)) })
})
app.delete('/api/credit-payments/:id', (req, res) => {
  db.prepare('DELETE FROM credit_payments WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

// ---------- 愿望 ----------
app.get('/api/wishes', (_req, res) => res.json({ items: listWishes() }))
app.post('/api/wishes', (req, res) => {
  const b = req.body || {}
  const id = genId()
  db.prepare('INSERT INTO wishes (id, name, target_amount, saved_amount, source_account, created_at) VALUES (?,?,?,?,?,?)')
    .run(id, b.name || '', Number(b.targetAmount || 0), Number(b.savedAmount || 0), b.sourceAccount || '', nowIso())
  res.json({ ok: true, item: mapWish(db.prepare('SELECT * FROM wishes WHERE id = ?').get(id)) })
})
app.put('/api/wishes/:id', (req, res) => {
  const b = req.body || {}
  const r = db.prepare('SELECT * FROM wishes WHERE id = ?').get(req.params.id)
  if (!r) return res.status(404).json({ error: '愿望不存在' })
  db.prepare('UPDATE wishes SET name=?, target_amount=?, saved_amount=?, source_account=? WHERE id=?')
    .run(b.name || r.name, Number(b.targetAmount != null ? b.targetAmount : r.target_amount), Number(b.savedAmount != null ? b.savedAmount : r.saved_amount), b.sourceAccount || r.source_account, req.params.id)
  res.json({ ok: true })
})
app.delete('/api/wishes/:id', (req, res) => {
  db.prepare('DELETE FROM wishes WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

// ---------- 方舟 OCR 代理 ----------
const OCR_PROMPT = [
  '你是记账截图识别助手。识别这张支付/账单截图【最上面第一笔】交易，提取记账信息。',
  '严格只输出一个 JSON 对象，不要 markdown 代码块、不要任何解释文字，格式：',
  '{"type":"expense","amount":"9.50","note":"商户名或商品名","accountType":"wechat","category":"food"}',
  '字段说明：',
  'type：支出 expense 或收入 income（退款/收款/工资为 income）',
  'amount：实际支付或收入金额，数字字符串，只保留数字不要货币符号',
  'note：收款方/商户名称或主要商品名（如 天天便利、烧鸡），只保留名称，去掉支付方式等描述，没有则空字符串',
  'accountType：微信支付=wechat；储蓄卡/银行卡=bank_card；交通银行信用卡=bocom_credit；广发银行信用卡=cgb_credit；无法判断默认 wechat',
  'category：food食材、transport交通、snack零食、daily日用品、entertainment娱乐、medical医疗、clothes衣服、electronics电子产品、pet宠物、other其他',
  '分类参考：超市买菜/生鲜食材/粮油食品/餐饮=food；打车/公交地铁/加油/停车=transport；便利店零食饮料=snack；日用百货/洗护=daily；电影/网吧/游戏/休闲=entertainment；药品就医=medical；服饰=clothes；数码=electronics；宠物=pet；无法判断=other',
  '若截图有多笔账单，只取最上面第一笔；若不是支付/账单页面，返回 {"type":"expense","amount":"","note":"","accountType":"wechat","category":""}'
].join('\n')

app.post('/api/ocr', async (req, res) => {
  const apiKey = process.env.ARK_API_KEY || ''
  const model = process.env.ARK_MODEL || ''
  if (!apiKey) return res.status(503).json({ error: '未配置 ARK_API_KEY：请在服务器环境变量中填入方舟 API Key' })
  if (!req.body.image) return res.status(400).json({ error: '缺少图片数据' })

  const arkPayload = {
    model,
    messages: [{
      role: 'user',
      content: [
        { type: 'image_url', image_url: { url: req.body.image } },
        { type: 'text', text: OCR_PROMPT }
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
})

// ---------- 健康检查 + 静态托管 + SPA 回退 ----------
app.get('/api/health', (_req, res) => res.json({ ok: true }))
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR))
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`[keeping-accounts] backend listening on http://0.0.0.0:${PORT}`)
})
