// 云函数 accounting：统一路由入口，全部数据按 _openid 隔离
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

const { buildSampleData, SAMPLE_VERSION } = require('./sample-data')
const { META_GROUPS, defaultMeta } = require('./meta-defaults')
const DOUBAO = require('./doubao-data')

const COLLECTIONS = ['expenses', 'incomes', 'balances', 'credit_payments', 'wishes', 'users']
const DATA_COLLECTIONS = ['expenses', 'incomes', 'balances', 'credit_payments', 'wishes']
const ACCOUNT_KEYS = [
  'bank_card', 'cmb', 'ccb', 'icbc',
  'wechat', 'alipay', 'unionpay', 'ecny',
  'bocom_credit', 'cgb_credit', 'cmb_credit', 'citic_credit', 'pingan_credit'
]
const SAMPLE_INITIAL = {
  bank_card: 12000, cmb: 8500, ccb: 3000, icbc: 1500,
  wechat: 800, alipay: 1200, unionpay: 300, ecny: 200,
  bocom_credit: 0, cgb_credit: 0, cmb_credit: 0, citic_credit: 0, pingan_credit: 0
}

const num = (v) => Number(v || 0)
const money = (v) => num(v).toFixed(2)
const ok = (data) => ({ ok: true, ...data })
const fail = (error) => ({ ok: false, error })

/* ---------------- 图片压缩（sharp：缩到 600 宽 / 转 JPEG，保证 OCR 在 3 秒超时内返回） ---------------- */
async function compressForOcr(buffer) {
  try {
    const sharp = require('sharp')
    const meta = await sharp(buffer).metadata()
    const pipeline = sharp(buffer).rotate()
    if (meta.width && meta.width > 600) pipeline.resize({ width: 600, withoutEnlargement: true })
    const out = await pipeline.jpeg({ quality: 65, mozjpeg: true }).toBuffer()
    return { buffer: out, mime: 'image/jpeg' }
  } catch (e) {
    let mime = 'image/jpeg'
    try {
      if (buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') mime = 'image/webp'
      else if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) mime = 'image/png'
    } catch (_) {}
    return { buffer, mime }
  }
}

/* ---------------- 豆包视觉识别（火山方舟 Ark，OpenAI 兼容接口） ---------------- */
async function recognizeByDoubao(buffer) {
  const https = require('https')
  const apiKey = process.env.ARK_API_KEY
  const model = process.env.ARK_MODEL || 'doubao-seed-2-0-mini-260215'
  const { buffer: img, mime } = await compressForOcr(buffer)
  const prompt = [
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
    '若截图有多笔账单，只取最上面第一笔；若不是支付/账单页面，返回 {"type":"expense","amount":"","note":"","accountType":"wechat","category":""}',
  ].join('\n')
  const payload = JSON.stringify({
    model,
    messages: [{ role: 'user', content: [
      { type: 'image_url', image_url: { url: 'data:' + mime + ';base64,' + img.toString('base64') } },
      { type: 'text', text: prompt },
    ] }],
    temperature: 0.1,
    max_tokens: 300,
    thinking: { type: 'disabled' },
  })
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'ark.cn-beijing.volces.com',
      path: '/api/v3/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
        'Content-Length': Buffer.byteLength(payload),
      },
    }, (res) => {
      let raw = ''
      res.on('data', (c) => (raw += c))
      res.on('end', () => {
        try {
          const j = JSON.parse(raw)
          if (j.error) return reject(new Error(j.error.message || '豆包接口错误'))
          const content = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || ''
          let txt = String(content).trim()
          const fence = txt.match(/```(?:json)?\s*([\s\S]*?)```/i)
          if (fence) txt = fence[1].trim()
          const brace = txt.match(/\{[\s\S]*\}/)
          if (!brace) return reject(new Error('豆包未返回有效 JSON：' + txt.slice(0, 120)))
          const obj = JSON.parse(brace[0])
          let amount = obj.amount != null ? String(obj.amount).replace(/[^\d.]/g, '') : ''
          if (amount) {
            const n = Number(amount)
            amount = !isNaN(n) && n > 0 ? n.toFixed(2) : ''
          }
          const accountType = ACCOUNT_KEYS.includes(obj.accountType) ? obj.accountType : 'wechat'
          const validCats = ['food', 'transport', 'snack', 'daily', 'entertainment', 'medical', 'clothes', 'electronics', 'pet', 'other']
          const category = validCats.includes(obj.category) ? obj.category : ''
          resolve({
            amount: amount || null,
            note: String(obj.note || '').slice(0, 30),
            accountType,
            category,
            type: obj.type === 'income' ? 'income' : 'expense',
          })
        } catch (e) {
          reject(new Error('豆包返回解析失败：' + (e.message || '') + ' / ' + raw.slice(0, 120)))
        }
      })
    })
    req.on('error', (e) => reject(new Error('豆包网络请求失败：' + e.message)))
    req.setTimeout(8000, () => req.destroy(new Error('豆包请求超时')))
    req.write(payload)
    req.end()
  })
}

/* ---------------- 种子 / 示例 ---------------- */
function stripId(row) {
  const { _id, _openid, ...rest } = row || {}
  return rest
}

async function getUserRecord(openid) {
  try {
    const r = await db.collection('users').where({ _openid: openid }).get()
    return r.data[0] || null
  } catch (e) {
    return null
  }
}

async function upsertUserFields(openid, fields) {
  try {
    const exist = await db.collection('users').where({ _openid: openid }).get()
    if (exist.data.length) {
      await db.collection('users').doc(exist.data[0]._id).update({ data: fields })
    } else {
      await db.collection('users').add({ data: { _openid: openid, ...fields } })
    }
  } catch (e) {}
}

async function isSeedCleared(openid) {
  const user = await getUserRecord(openid)
  return !!(user && user.seedCleared)
}

async function markSeedCleared(openid, cleared = true) {
  try {
    const exist = await db.collection('users').where({ _openid: openid }).get()
    if (exist.data.length) {
      await db.collection('users').doc(exist.data[0]._id).update({ data: { seedCleared: !!cleared } })
    } else if (cleared) {
      await db.collection('users').add({ data: { _openid: openid, seedCleared: true, seedClearedAt: new Date() } })
    }
  } catch (e) {}
}

async function markSampleVersion(openid, version) {
  await upsertUserFields(openid, { sampleVersion: version })
}

/* ---------------- 字典（与 H5 /api/meta 对齐） ---------------- */
function mergeMeta(saved) {
  const base = defaultMeta()
  const out = {}
  META_GROUPS.forEach((key) => {
    const list = saved && Array.isArray(saved[key]) ? saved[key].filter((x) => x && x.key && x.name) : []
    out[key] = list.length ? list : base[key]
  })
  return out
}

async function getUserMeta(openid) {
  const u = await getUserRecord(openid)
  return mergeMeta(u && u.meta)
}

async function saveUserMetaGroup(openid, group, list) {
  if (!META_GROUPS.includes(group)) throw new Error('字典分组不存在')
  const current = await getUserMeta(openid)
  const cleaned = (Array.isArray(list) ? list : [])
    .filter((x) => x && x.key && x.name)
    .map((x) => {
      const row = { key: String(x.key), name: String(x.name) }
      if (x.color) row.color = String(x.color)
      return row
    })
  const meta = { ...current, [group]: cleaned }
  await upsertUserFields(openid, { meta })
  return meta
}

async function insertSampleForUser(openid) {
  const d = buildSampleData()
  for (const e of d.expenses) await db.collection('expenses').add({ data: { ...stripId(e), _openid: openid } })
  for (const i of d.incomes) await db.collection('incomes').add({ data: { ...stripId(i), _openid: openid } })
  for (const p of d.creditPayments) await db.collection('credit_payments').add({ data: { ...stripId(p), _openid: openid } })
  for (const w of d.wishes) await db.collection('wishes').add({ data: { ...stripId(w), _openid: openid } })
  for (const k of Object.keys(SAMPLE_INITIAL)) {
    await db.collection('balances').add({ data: { accountType: k, currentBalance: SAMPLE_INITIAL[k], isSample: true, _openid: openid } })
  }
  await markSampleVersion(openid, SAMPLE_VERSION)
  return {
    expenses: d.expenses.length,
    incomes: d.incomes.length,
    creditPayments: d.creditPayments.length,
    wishes: d.wishes.length
  }
}

async function removeUserDocs(openid, names) {
  let removed = 0
  for (const c of names) {
    const r = await db.collection(c).where({ _openid: openid }).get()
    for (const row of r.data) {
      await db.collection(c).doc(row._id).remove()
      removed++
    }
  }
  return removed
}

// 判断一条记录是否属于示例/旧测试播种数据（不会把用户手工数据当成示例）
function isSampleLikeRow(row, coll) {
  if (!row) return true
  if (row.isSample) return true
  const note = String(row.note || '')
  if (note.indexOf('示例-') === 0 || note.indexOf('测试-') === 0 || note.indexOf('测试') === 0) return true
  // 旧版自动播种的余额行只有 accountType，没有 currentBalance
  if (coll === 'balances' && row.currentBalance === undefined) return true
  return false
}

async function inspectUserData(openid) {
  let total = 0
  let allSample = true
  for (const c of DATA_COLLECTIONS) {
    const r = await db.collection(c).where({ _openid: openid }).limit(1000).get()
    for (const row of r.data) {
      total++
      if (!isSampleLikeRow(row, c)) allSample = false
    }
  }
  return { total, allSample }
}

async function ensureSeeded(openid) {
  const user = await getUserRecord(openid)
  if (user && Number(user.sampleVersion || 0) === SAMPLE_VERSION) return false
  const { total, allSample } = await inspectUserData(openid)
  if (total === 0) {
    if (user && user.seedCleared) return false
    await importSeed(openid)
    return true
  }
  // 旧版示例/测试数据（且没有用户真实数据）自动升级为当前 H5 同步示例
  const version = Number((user && user.sampleVersion) || 0)
  if (version !== SAMPLE_VERSION && allSample) {
    await removeUserDocs(openid, DATA_COLLECTIONS)
    await importSeed(openid)
    return true
  }
  return false
}

async function importSeed(openid) {
  return insertSampleForUser(openid)
}

async function resetSeed(openid) {
  await removeUserDocs(openid, DATA_COLLECTIONS)
  const counts = await importSeed(openid)
  await markSeedCleared(openid, false)
  return counts.expenses
}

/* ---------------- 余额计算 ---------------- */
async function computeBalances(openid, opts = {}) {
  const balRes = await db.collection('balances').where({ _openid: openid }).get()
  const balMap = {}
  balRes.data.forEach((b) => (balMap[b.accountType] = b))

  const agg = {}
  ACCOUNT_KEYS.forEach((k) => (agg[k] = { base: opts.flowOnly ? 0 : num(balMap[k] && balMap[k].currentBalance), expense: 0, income: 0, payOut: 0, payIn: 0, wishOut: 0 }))

  const expRes = await db.collection('expenses').where({ _openid: openid }).field({ accountType: true, amount: true }).get()
  expRes.data.forEach((e) => { if (agg[e.accountType]) agg[e.accountType].expense += num(e.amount) })

  const incRes = await db.collection('incomes').where({ _openid: openid }).field({ accountType: true, amount: true }).get()
  incRes.data.forEach((i) => { if (agg[i.accountType]) agg[i.accountType].income += num(i.amount) })

  const payRes = await db.collection('credit_payments').where({ _openid: openid }).field({ cardType: true, sourceAccount: true, amount: true }).get()
  payRes.data.forEach((p) => {
    if (agg[p.sourceAccount]) agg[p.sourceAccount].payOut += num(p.amount)
    if (agg[p.cardType]) agg[p.cardType].payIn += num(p.amount)
  })

  const wishRes = await db.collection('wishes').where({ _openid: openid }).field({ sourceAccount: true, savedAmount: true }).get()
  wishRes.data.forEach((w) => { if (agg[w.sourceAccount]) agg[w.sourceAccount].wishOut += num(w.savedAmount) })

  return ACCOUNT_KEYS.map((k) => {
    const a = agg[k]
    return {
      id: balMap[k] ? balMap[k]._id : k,
      accountType: k,
      currentBalance: money(a.base + a.income - a.expense - a.payOut + a.payIn - a.wishOut)
    }
  })
}

async function computeStats(openid, meta) {
  const pad = (n) => String(n).padStart(2, '0')
  const now = new Date()
  const ym = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
  const [exp, inc] = await Promise.all([
    db.collection('expenses').where({ _openid: openid }).get(),
    db.collection('incomes').where({ _openid: openid }).get()
  ])
  let monthExpense = 0
  let monthIncome = 0
  const catAgg = {}
  exp.data.forEach((e) => {
    if (String(e.expenseDate || '').startsWith(ym)) {
      monthExpense += num(e.amount)
      const k = e.category || 'other'
      catAgg[k] = (catAgg[k] || 0) + num(e.amount)
    }
  })
  inc.data.forEach((i) => {
    if (String(i.incomeDate || '').startsWith(ym)) monthIncome += num(i.amount)
  })
  const cats = (meta && meta.expenseCategories) || []
  const validKeys = new Set(cats.map((c) => c.key))
  const other = cats.find((c) => c.key === 'other')
  Object.keys(catAgg).forEach((k) => {
    if (!validKeys.has(k) && other) {
      catAgg.other = (catAgg.other || 0) + catAgg[k]
      delete catAgg[k]
    }
  })
  const categoryBreakdown = cats.filter((c) => catAgg[c.key]).map((c) => ({
    key: c.key, name: c.name, color: c.color, amount: Number(catAgg[c.key].toFixed(2))
  }))
  const sevenDays = []
  for (let i = 6; i >= 0; i -= 1) {
    const dt = new Date(now)
    dt.setDate(now.getDate() - i)
    const ds = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`
    let expense = 0
    exp.data.forEach((e) => { if (e.expenseDate === ds) expense += num(e.amount) })
    sevenDays.push({ date: ds.slice(5), expense: expense.toFixed(2) })
  }
  return {
    monthExpense: money(monthExpense),
    monthIncome: money(monthIncome),
    categoryBreakdown,
    sevenDays
  }
}

async function loadAllData(openid) {
  const meta = await getUserMeta(openid)
  const [exp, inc, pays, wishes, balances, stats] = await Promise.all([
    db.collection('expenses').where({ _openid: openid }).get(),
    db.collection('incomes').where({ _openid: openid }).get(),
    db.collection('credit_payments').where({ _openid: openid }).get(),
    db.collection('wishes').where({ _openid: openid }).get(),
    computeBalances(openid),
    computeStats(openid, meta)
  ])
  const balRows = await db.collection('balances').where({ _openid: openid }).get()
  const initialBalances = balRows.data.map((b) => ({
    accountType: b.accountType,
    amount: num(b.currentBalance),
    balanceDate: b.balanceDate || '',
    isSample: !!b.isSample
  }))
  return {
    expenses: exp.data.map(stripId),
    incomes: inc.data.map(stripId),
    creditPayments: pays.data.map(stripId),
    wishes: wishes.data.map(stripId),
    balances,
    initialBalances,
    balanceHistory: [],
    stats,
    meta
  }
}

/* ---------------- 主入口 ---------------- */
exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const openid = OPENID
  const path = event.path || ''
  const body = event.body || {}
  const method = body._method || (event.method ? String(event.method).toUpperCase() : 'GET')

  const seg = path.replace(/^\//, '').split('/')
  // seg: [api, resource, ...rest]
  if (seg[0] !== 'api') return fail('bad path')

  // 公共示例数据不触发当前用户自动播种
  if (seg[1] !== 'public-mock') {
    try {
      await ensureSeeded(openid)
    } catch (e) {
      // 种子失败不阻断，继续走只读接口
    }
  }

  /* ---- 聚合全量（与 H5 /api/all 同结构） ---- */
  if (seg[1] === 'all' && method === 'GET') {
    return ok(await loadAllData(openid))
  }

  /* ---- 字典 ---- */
  if (seg[1] === 'meta') {
    if (method === 'GET' || !seg[2]) return ok({ meta: await getUserMeta(openid) })
    if (method === 'POST' && seg[2]) {
      try {
        const meta = await saveUserMetaGroup(openid, seg[2], body.list)
        return ok({ meta })
      } catch (e) {
        return fail(e.message || '保存字典失败')
      }
    }
    return ok({ meta: await getUserMeta(openid) })
  }

  /* ---- 手动校准余额（仅银行账户 / 电子钱包，反推初始金额） ---- */
  if (seg[1] === 'balances' && seg[2] && method === 'PUT') {
    const accountType = seg[2]
    const meta = await getUserMeta(openid)
    const editable = [...(meta.accounts || []), ...(meta.eWallets || [])].some((a) => a.key === accountType)
    if (!editable) {
      const isCredit = (meta.creditCards || []).some((c) => c.key === accountType)
      return fail(isCredit ? '信用卡余额只通过支出和还款联动' : '账户不存在')
    }
    const target = Number(body.balance)
    if (!Number.isFinite(target)) return fail('请输入有效金额')
    const flowList = await computeBalances(openid, { flowOnly: true })
    const flow = num((flowList.find((b) => b.accountType === accountType) || {}).currentBalance)
    const initial = Math.round((target - flow) * 100) / 100
    const exist = await db.collection('balances').where({ _openid: openid, accountType }).get()
    const d = new Date()
    const p = (n) => String(n).padStart(2, '0')
    const balanceDate = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
    const payload = { accountType, currentBalance: initial, balanceDate, isSample: false }
    if (exist.data.length) await db.collection('balances').doc(exist.data[0]._id).update({ data: payload })
    else await db.collection('balances').add({ data: { ...payload, _openid: openid } })
    return ok({ accountType, balance: money(target), initialBalance: initial, balanceDate })
  }

  /* ---- 公共示例数据（未登录用户看） ---- */
  if (seg[1] === 'public-mock') {
    return ok(buildSampleData())
  }

  /* ---- 支出 ---- */
  if (seg[1] === 'expenses') {
    if (seg[2] === 'stats') {
      const ym = new Date().toISOString().slice(0, 7)
      const exp = await db.collection('expenses').where({ _openid: openid }).get()
      const inc = await db.collection('incomes').where({ _openid: openid }).get()
      const monthExpense = exp.data.filter((e) => e.expenseDate.startsWith(ym)).reduce((s, e) => s + num(e.amount), 0)
      const monthIncome = inc.data.filter((i) => i.incomeDate.startsWith(ym)).reduce((s, i) => s + num(i.amount), 0)
      const catMap = {}
      exp.data.forEach((e) => { catMap[e.category] = (catMap[e.category] || 0) + num(e.amount) })
      const categoryBreakdown = Object.keys(catMap).map((k) => ({ category: k, amount: money(catMap[k]) })).sort((a, b) => b.amount - a.amount)
      // 7 天趋势
      const days = []
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i)
        const p = (n) => String(n).padStart(2, '0')
        const ds = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
        days.push({
          date: ds.slice(5),
          expense: money(exp.data.filter((e) => e.expenseDate === ds).reduce((s, e) => s + num(e.amount), 0)),
          income: money(inc.data.filter((i) => i.incomeDate === ds).reduce((s, i) => s + num(i.amount), 0)),
        })
      }
      return ok({ monthExpense: money(monthExpense), monthIncome: money(monthIncome), categoryBreakdown, sevenDays: days })
    }
    if (seg[2] === 'daily-summary') {
      const today = new Date(); const p = (n) => String(n).padStart(2, '0')
      const td = `${today.getFullYear()}-${p(today.getMonth() + 1)}-${p(today.getDate())}`
      const r = await db.collection('expenses').where({ _openid: openid, expenseDate: td }).get()
      const total = r.data.reduce((s, e) => s + num(e.amount), 0)
      return ok({ data: { total: money(total), count: r.data.length, items: r.data } })
    }
    if (seg[2] === 'group-by-date') {
      const r = await db.collection('expenses').where({ _openid: openid }).orderBy('createdAt', 'desc').get()
      const map = {}
      r.data.forEach((e) => { if (!map[e.expenseDate]) map[e.expenseDate] = []; map[e.expenseDate].push(e) })
      const groups = Object.keys(map).sort((a, b) => (a < b ? 1 : -1)).map((d) => ({ date: d, items: map[d] }))
      return ok({ groups })
    }
    if (seg.length >= 4 && seg[2]) {
      const id = seg[2]
      if (seg[3] === 'update') {
        await db.collection('expenses').where({ _openid: openid, _id: id }).update({ data: body })
        return ok({ ok: true })
      }
      if (seg[3] === 'delete') {
        await db.collection('expenses').where({ _openid: openid, _id: id }).remove()
        return ok({ ok: true })
      }
    }
    if (method === 'POST') {
      const row = { amount: num(body.amount), category: body.category, note: body.note || '', expenseDate: body.expenseDate || '', accountType: body.accountType || 'wechat', createdAt: new Date() }
      await db.collection('expenses').add({ data: { ...row, _openid: openid } })
      return ok(row)
    }
    const r = await db.collection('expenses').where({ _openid: openid }).orderBy('createdAt', 'desc').get()
    return ok({ items: r.data })
  }

  /* ---- 收入 ---- */
  if (seg[1] === 'incomes') {
    if (seg[2] === 'stats') {
      const ym = new Date().toISOString().slice(0, 7)
      const inc = await db.collection('incomes').where({ _openid: openid }).get()
      const monthIncome = inc.data.filter((i) => i.incomeDate.startsWith(ym)).reduce((s, i) => s + num(i.amount), 0)
      return ok({ monthIncome: money(monthIncome) })
    }
    if (seg[2] === 'daily-summary') {
      const today = new Date(); const p = (n) => String(n).padStart(2, '0')
      const td = `${today.getFullYear()}-${p(today.getMonth() + 1)}-${p(today.getDate())}`
      const r = await db.collection('incomes').where({ _openid: openid, incomeDate: td }).get()
      const total = r.data.reduce((s, i) => s + num(i.amount), 0)
      return ok({ data: { total: money(total), count: r.data.length, items: r.data } })
    }
    if (seg.length >= 4 && seg[2]) {
      const id = seg[2]
      if (seg[3] === 'update') { await db.collection('incomes').where({ _openid: openid, _id: id }).update({ data: body }); return ok({ ok: true }) }
      if (seg[3] === 'delete') { await db.collection('incomes').where({ _openid: openid, _id: id }).remove(); return ok({ ok: true }) }
    }
    if (method === 'POST') {
      const row = { amount: num(body.amount), source: body.source || 'other', note: body.note || '', incomeDate: body.incomeDate || '', accountType: body.accountType || 'wechat', createdAt: new Date() }
      await db.collection('incomes').add({ data: { ...row, _openid: openid } })
      return ok(row)
    }
    const r = await db.collection('incomes').where({ _openid: openid }).orderBy('createdAt', 'desc').get()
    return ok({ items: r.data })
  }

/* ---- 备份导出（与 H5 备份格式互通） ---- */
  if (seg[1] === 'backup' && method === 'GET') {
    const all = await loadAllData(openid)
    return ok({
      app: 'keeping-accounts',
      format: 1,
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        expenses: all.expenses,
        incomes: all.incomes,
        creditPayments: all.creditPayments,
        wishes: all.wishes,
        initialBalances: all.initialBalances,
        balanceHistory: all.balanceHistory,
        balances: all.balances,
        meta: all.meta
      }
    })
  }

  /* ---- 示例数据管理 ---- */
  if (seg[1] === 'sample') {
    if (seg[2] === 'ensure' && method === 'POST') {
      const loaded = await ensureSeeded(openid)
      return ok({ loaded })
    }
    if (method === 'POST') {
      let hasData = false
      for (const c of ['expenses', 'incomes', 'credit_payments', 'wishes']) {
        const r = await db.collection(c).where({ _openid: openid }).count()
        if (r.total > 0) { hasData = true; break }
      }
      if (hasData) return fail('已有数据时不可载入示例')
      const counts = await insertSampleForUser(openid)
      await markSeedCleared(openid, true)
      return ok({ loaded: true, counts })
    }
    if (method === 'DELETE') {
      let removed = 0
      for (const c of DATA_COLLECTIONS) {
        const r = await db.collection(c).where({ _openid: openid }).get()
        for (const row of r.data) {
          const note = String(row.note || '')
          const isSample = !!row.isSample || note.indexOf('示例-') === 0 || note.indexOf('测试-') === 0 || note.indexOf('测试') === 0
          if (!isSample) continue
          await db.collection(c).doc(row._id).remove()
          removed++
        }
      }
      await markSeedCleared(openid, true)
      return ok({ removed })
    }
  }

  /* ---- 清空全部 ---- */
  if (seg[1] === 'all' && method === 'DELETE') {
    const removed = await removeUserDocs(openid, DATA_COLLECTIONS)
    await markSeedCleared(openid, true)
    await upsertUserFields(openid, { meta: defaultMeta() })
    return ok({ removed })
  }

/* ---- 数据导入（豆包版迁移 / 备份恢复），按 sourceId 去重合并 ---- */
  if (seg[1] === 'import') {
    const d = body.data || body
    const stats = { expenses: { add: 0, skip: 0 }, incomes: { add: 0, skip: 0 }, balances: { upsert: 0 }, creditPayments: { add: 0, skip: 0 }, wishes: { add: 0, skip: 0 }, seedRemoved: 0 }

    // 备份恢复：覆盖当前用户全部账单
    if (body.replace) {
      await removeUserDocs(openid, DATA_COLLECTIONS)
      await markSeedCleared(openid, true)
    }
    if (d.meta) {
      try { await upsertUserFields(openid, { meta: mergeMeta(d.meta) }) } catch (e) {}
    }

    // 首次导入：清除自动播种的测试数据（note 以"测试-"开头）
    const cleanSeed = async (coll) => {
      const r = await db.collection(coll).where({ _openid: openid }).get()
      for (const row of r.data) {
        const isSeed = (row.note && String(row.note).indexOf('测试-') === 0) || (row.note && String(row.note).indexOf('测试') === 0)
        if (isSeed) { await db.collection(coll).doc(row._id).remove(); stats.seedRemoved++ }
      }
    }
    await cleanSeed('expenses')
    await cleanSeed('incomes')

    // 通用：按 sourceId 或指纹去重插入
    const upsertRecords = async (coll, rows, dateField, statKey) => {
      const existing = await db.collection(coll).where({ _openid: openid }).get()
      const haveIds = new Set(existing.data.map((r) => r.sourceId).filter(Boolean))
      const haveFp = new Set(existing.data.map((r) => `${r[dateField]}|${r.amount}|${r.note || ''}`))
      for (const row of rows || []) {
        const fp = `${row[dateField]}|${row.amount}|${row.note || ''}`
        if ((row.sourceId && haveIds.has(row.sourceId)) || haveFp.has(fp)) { stats[statKey].skip++; continue }
        await db.collection(coll).add({ data: { ...stripId(row), _openid: openid } })
        if (row.sourceId) haveIds.add(row.sourceId)
        haveFp.add(fp)
        stats[statKey].add++
      }
    }

    await upsertRecords('expenses', d.expenses, 'expenseDate', 'expenses')
    await upsertRecords('incomes', d.incomes, 'incomeDate', 'incomes')
    await upsertRecords('credit_payments', d.creditPayments, 'payDate', 'creditPayments')

    // 愿望按 name 去重
    const upsertNamed = async (coll, rows, statKey) => {
      const existing = await db.collection(coll).where({ _openid: openid }).get()
      const have = new Set(existing.data.map((r) => r.name))
      for (const row of rows || []) {
        if (!row.name) continue
        if (have.has(row.name)) { stats[statKey].skip++; continue }
        await db.collection(coll).add({ data: { ...stripId(row), _openid: openid } })
        have.add(row.name)
        stats[statKey].add++
      }
    }
    await upsertNamed('wishes', d.wishes, 'wishes')

    // 余额：优先使用 H5 备份的 initialBalances（初始基准）；旧格式 balances 快照也兼容
    const initRows = Array.isArray(d.initialBalances) && d.initialBalances.length
      ? d.initialBalances
      : (Array.isArray(d.balances) ? d.balances : []).map((b) => ({
          accountType: b.accountType,
          amount: b.currentBalance !== undefined ? b.currentBalance : b.amount,
          balanceDate: b.balanceDate || '',
          isSample: !!b.isSample
        }))
    for (const b of initRows) {
      if (!b.accountType) continue
      const exist = await db.collection('balances').where({ _openid: openid, accountType: b.accountType }).get()
      const payload = {
        accountType: b.accountType,
        currentBalance: num(b.amount),
        balanceDate: b.balanceDate || '',
        isSample: !!b.isSample
      }
      if (exist.data.length) await db.collection('balances').doc(exist.data[0]._id).update({ data: payload })
      else await db.collection('balances').add({ data: { ...payload, _openid: openid } })
      stats.balances.upsert++
    }

    await markSeedCleared(openid, true)
    return ok({ imported: true, stats })
  }

  /* ---- 公共示例数据（未登录用户看） ---- */
  if (seg[1] === 'public-mock') {
    return ok(buildSampleData())
  }
  /* ---- OCR 截图识别 ---- */
  if (seg[1] === 'ocr') {
    const fileID = body.fileID
    if (!fileID) return fail('缺少图片 fileID')
    let dl
    try {
      dl = await cloud.downloadFile({ fileID })
    } catch (e) {
      return fail('图片下载失败：' + (e.errMsg || e.message || ''))
    }
    const buffer = dl.fileContent

    // ============ 通道 0：豆包视觉大模型（火山方舟），最准，优先使用 ============
    const arkKey = process.env.ARK_API_KEY
    if (arkKey) {
      try {
        const parsed = await recognizeByDoubao(buffer)
        return ok({ data: Object.assign({ provider: 'doubao' }, parsed) })
      } catch (e) {
        // 豆包失败则继续降级到传统 OCR
        console.error('[OCR] doubao failed:', e.message || e)
      }
    }

    // 从识别文本中解析金额 / 商户 / 账户 / 分类
    const parseOcrText = (text) => {
      const pick = (re) => {
        const mm = text.match(re)
        if (!mm) return null
        const n = mm[1]
        if (!n.includes('.') && n.split('.')[0].length >= 5) return null
        return n
      }
      let amount = pick(/(?:实付(?:款)?|付款(?:金额)?|支付(?:金额)?|合计(?:金额)?|总计|交易金额|消费金额|应收|金额)[^\d¥￥]{0,8}[¥￥]?\s*(\d+(?:\.\d{1,2})?)/)
      if (!amount) amount = pick(/[¥￥]\s*(\d+(?:\.\d{1,2})?)/)
      if (!amount) {
        const cands = (text.match(/\d+\.\d{2}/g) || []).filter((x) => Number(x) > 0 && Number(x) < 100000)
        if (cands.length) amount = cands[cands.length - 1]
      }
      amount = amount ? Number(amount).toFixed(2) : null
      let note = ''
      const shopMatch = text.match(/([一-龥A-Za-z0-9（）()·]{2,14}?(?:超市|便利店|商店|餐厅|饭店|餐馆|快餐店|奶茶|咖啡|酒店|宾馆|药房|药店|生鲜|专营店|旗舰店|门店|商行|店铺|便利|中心|广场|市场|店))/)
      if (shopMatch) note = shopMatch[1]
      let accountType = 'wechat'
      if (text.includes('广发')) accountType = 'cgb_credit'
      else if (text.includes('交通') || text.includes('交行')) accountType = 'bocom_credit'
      else if (text.includes('银行卡') || text.includes('储蓄卡') || text.includes('借记卡')) accountType = 'bank_card'
      let category = ''
      if (/(?:餐|食|饭|面馆|奶茶|咖啡|炸鸡|烧烤|火锅|小吃|米线|粉)/.test(note)) category = 'food'
      else if (/(?:便利|超市|商店|生鲜|副食)/.test(note)) category = 'snack'
      else if (/(?:药店|药房|医院|诊所)/.test(note)) category = 'medical'
      else if (/(?:宠物)/.test(note)) category = 'pet'
      return { amount, note, accountType, category, rawText: text.slice(0, 500) }
    }

    // ============ 通道 1：微信开放接口 ocr.printedText（已认证小程序 100 次/天免费） ============
    let text = ''
    let provider = ''
    let wxErr = ''
    try {
      const ocrRes = await cloud.openapi.ocr.printedText({
        type: 'photo',
        img: { contentType: 'image/jpeg', value: buffer },
      })
      const items = (ocrRes.items || []).map((i) => (typeof i === 'string' ? i : i.text)).filter(Boolean)
      text = items.join('\n')
      provider = 'wx'
    } catch (e) {
      wxErr = e.errMsg || e.message || '微信OCR不可用'
    }

    // ============ 通道 2：腾讯云 OCR（需配置 TENCENT_SECRET_ID / TENCENT_SECRET_KEY，每月 1000 次免费） ============
    const secretId = process.env.TENCENT_SECRET_ID
    const secretKey = process.env.TENCENT_SECRET_KEY
    if (!text && secretId && secretKey) {
      try {
        const tencentcloud = require('tencentcloud-sdk-nodejs-ocr')
        const OcrClient = tencentcloud.ocr.v20181119.Client
        const client = new OcrClient({
          credential: { secretId, secretKey },
          region: process.env.TENCENT_REGION || 'ap-beijing',
          profile: { httpProfile: { endpoint: 'ocr.tencentcloudapi.com' } },
        })
        const resp = await client.GeneralBasicOCR({ ImageBase64: buffer.toString('base64') })
        text = (resp.TextDetections || []).map((d) => d.DetectedText).filter(Boolean).join('\n')
        provider = 'tencent'
      } catch (e) {
        return fail('OCR 识别失败（腾讯云）：' + (e.message || e.code || '未知错误') + '；微信OCR：' + wxErr)
      }
    }

    if (!text) {
      return fail('OCR 额度不足或未开通。推荐配置豆包视觉（火山方舟 ARK_API_KEY，识别更准）；或在微信公众平台开通「通用印刷体识别」（100 次/天免费）；或配置腾讯云密钥（每月 1000 次免费）。微信返回：' + wxErr)
    }
    return ok({ data: Object.assign({ provider }, parseOcrText(text)) })
  }

  /* ---- 余额 ---- */
  if (seg[1] === 'balances') {
    const items = await computeBalances(openid)
    return ok({ items })
  }

  /* ---- 信用卡还款 ---- */
  if (seg[1] === 'credit-payments') {
    if (seg[2] === 'summary') {
      const items = await computeBalances(openid)
      return ok({
        bocom: items.find((b) => b.accountType === 'bocom_credit') || { currentBalance: '0.00' },
        cgb: items.find((b) => b.accountType === 'cgb_credit') || { currentBalance: '0.00' },
      })
    }
    if (seg.length >= 4 && seg[2] && seg[3] === 'delete') {
      await db.collection('credit_payments').where({ _openid: openid, _id: seg[2] }).remove()
      return ok({ ok: true })
    }
    if (method === 'POST') {
      const row = { amount: num(body.amount), cardType: body.cardType, sourceAccount: body.sourceAccount || 'wechat', payDate: body.payDate || '', note: body.note || '', createdAt: new Date() }
      await db.collection('credit_payments').add({ data: { ...row, _openid: openid } })
      return ok(row)
    }
    const r = await db.collection('credit_payments').where({ _openid: openid }).orderBy('createdAt', 'desc').get()
    return ok({ items: r.data })
  }

  /* ---- 愿望清单 ---- */
  if (seg[1] === 'wishes') {
    if (seg.length >= 4 && seg[2]) {
      const id = seg[2]
      if (seg[3] === 'update') { await db.collection('wishes').where({ _openid: openid, _id: id }).update({ data: body }); return ok({ ok: true }) }
      if (seg[3] === 'delete') { await db.collection('wishes').where({ _openid: openid, _id: id }).remove(); return ok({ ok: true }) }
    }
    if (method === 'POST') {
      const row = {
        name: body.name,
        targetAmount: num(body.targetAmount),
        savedAmount: num(body.savedAmount || 0),
        savedCount: num(body.savedCount || 0),
        sourceAccount: body.sourceAccount || '',
        isSample: !!body.isSample,
        createdAt: new Date()
      }
      await db.collection('wishes').add({ data: { ...row, _openid: openid } })
      return ok(row)
    }
    const r = await db.collection('wishes').where({ _openid: openid }).orderBy('createdAt', 'desc').get()
    return ok({ items: r.data })
  }


  /* ---- 用户 ---- */
  if (seg[1] === 'user') {
    // 登录：返回 openid + 是否已登记 + 手机号绑定状态
    if (seg[2] === 'login') {
      const exist = await db.collection('users').where({ _openid: openid }).get()
      const row = exist.data[0]
      return ok({
        openid,
        registered: !!row,
        phone: row ? (row.phone || '') : '',
        profile: row ? { nickname: row.nickname, avatarUrl: row.avatarUrl || '', phone: row.phone || '' } : null,
      })
    }
    // 绑定手机号：前端 button open-type=getPhoneNumber 拿到 code，这里换手机号
    if (seg[2] === 'bind-phone') {
      const phone = String(body.phone || '').trim()
      if (!/^1\d{10}$/.test(phone)) return fail('手机号格式不正确')
      try {
        const exist = await db.collection('users').where({ _openid: openid }).get()
        if (exist.data.length) {
          await db.collection('users').doc(exist.data[0]._id).update({ data: { phone, boundAt: new Date() } })
        } else {
          await db.collection('users').add({
            data: { _openid: openid, phone, nickname: '', boundAt: new Date() },
          })
        }
        // 豆包版数据迁移：手机号 18801112351（幂等，内部去重）
        if (phone === '18801112351' || phone === '18801113351') {
          try { await migrateDoubao(openid) } catch (e) { console.error('迁移失败', e) }
        }
        return ok({ phone })
      } catch (e) {
        return fail('绑定手机号失败: ' + (e.message || e))
      }
    }
    if (seg[2] === 'register') {
      const nickname = String(body.nickname || '').trim()
      if (!nickname) return fail('昵称不能为空')
      const exist = await db.collection('users').where({ _openid: openid }).get()
      const profile = { nickname, avatarUrl: String(body.avatarUrl || ''), registeredAt: new Date() }
      if (exist.data.length) await db.collection('users').doc(exist.data[0]._id).update({ data: profile })
      else await db.collection('users').add({ data: { ...profile, _openid: openid } })
      return ok({ profile })
    }
    if (seg[2] === 'profile') {
      const exist = await db.collection('users').where({ _openid: openid }).get()
      const row = exist.data[0]
      return ok({ profile: row ? { nickname: row.nickname, avatarUrl: row.avatarUrl || '', phone: row.phone || '', registeredAt: row.registeredAt } : null })
    }
  }

  /* ---- 种子 ---- */
  if (seg[1] === 'seed') {
    if (seg[2] === 'reset' && method === 'POST') {
      const n = await resetSeed(openid)
      return ok({ reset: true, expenses: n })
    }
    const seeded = await ensureSeeded(openid)
    const r = await db.collection('expenses').where({ _openid: openid }).count()
    return ok({ seeded, total: r.total })
  }

    if (path === '/api/users-debug') {
      const colls = ['users', 'expenses', 'incomes', 'balances', 'wishes', 'credit_payments']
      const out = {}
      for (const c of colls) {
        try { const r = await db.collection(c).count(); out[c] = r.total } catch (e) { out[c] = 'err' }
      }
      const users = await db.collection('users').limit(50).get()
      return ok({ counts: out, users: users.data })
    }

    // 一次性管理迁移：定位手机号 18801112351 用户，把豆包数据推送到其 openid
    if (path === '/api/admin-migrate-doubao') {
      const PHONES = ['18801112351', '18801113351']
      const targets = []
      if (body.openid) targets.push({ _openid: String(body.openid), phone: body.phone || '' })
      const u = await db.collection('users').where({ phone: _.in(PHONES) }).get()
      for (const row of u.data) targets.push({ _openid: row._openid, phone: row.phone })
      const seen = new Set()
      const uniq = targets.filter((t) => { if (seen.has(t._openid)) return false; seen.add(t._openid); return true })
      if (!uniq.length) return ok({ migrated: false, reason: '用户尚未绑定该手机号，登录绑定后将自动迁移' })
      const results = []
      for (const t of uniq) {
        const stats = await migrateDoubao(t._openid)
        const expAll = await db.collection('expenses').where({ _openid: t._openid }).get()
        const incAll = await db.collection('incomes').where({ _openid: t._openid }).get()
        const balAll = await db.collection('balances').where({ _openid: t._openid }).get()
        const seedCount = expAll.data.filter((r) => r.note && String(r.note).indexOf('测试') === 0).length
        results.push({
          openid: t._openid,
          phone: t.phone,
          stats,
          counts: { expenses: expAll.data.length, incomes: incAll.data.length, balances: balAll.data.length, seedExpenses: seedCount },
          expenseNotes: expAll.data.map((r) => r.note),
          balances: balAll.data.map((b) => ({ accountType: b.accountType, currentBalance: b.currentBalance })),
        })
      }
      return ok({ migrated: true, userCount: uniq.length, results })
    }

    // 一次性去重修复：删除目标用户早期无 sourceId 的重复导入副本（按 note 与权威集匹配），保留权威数据
    if (path === '/api/admin-dedupe-doubao') {
      const PHONES = ['18801112351', '18801113351']
      const u = await db.collection('users').where({ phone: _.in(PHONES) }).get()
      const out = []
      for (const row of u.data) {
        const openid = row._openid
        const dedupe = async (coll) => {
          const all = await db.collection(coll).where({ _openid: openid }).get()
          const norm = (s) => String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}\u{2190}-\u{21FF}]/gu, '').replace(/[\s\p{P}]+/gu, '').trim()
          const authNotes = new Set(all.data.filter((r) => r.sourceId).map((r) => norm(r.note)))
          let removed = 0
          const keptNoSource = []
          for (const r of all.data) {
            if (!r.sourceId && authNotes.has(norm(r.note))) { await db.collection(coll).doc(r._id).remove(); removed++ }
            else if (!r.sourceId) { keptNoSource.push(r.note) }
          }
          const after = await db.collection(coll).where({ _openid: openid }).count()
          return { removed, keptNoSource, finalCount: after.total }
        }
        const exp = await dedupe('expenses')
        const inc = await dedupe('incomes')
        const reMigrate = await migrateDoubao(openid)
        out.push({ openid, phone: row.phone, expenses: exp, incomes: inc, reMigrate })
      }
      return ok({ deduped: true, results: out })
    }
// 数据集导入（清测试种子 + sourceId/指纹去重 + 余额 upsert），幂等
async function importDataset(openid, d) {
  const stats = { expenses: { add: 0, skip: 0 }, incomes: { add: 0, skip: 0 }, balances: { upsert: 0 }, creditPayments: { add: 0, skip: 0 }, wishes: { add: 0, skip: 0 }, seedRemoved: 0 }
  const cleanSeed = async (coll) => {
    const r = await db.collection(coll).where({ _openid: openid }).get()
    for (const row of r.data) {
      const isSeed = row.note && String(row.note).indexOf('测试') === 0
      if (isSeed) { await db.collection(coll).doc(row._id).remove(); stats.seedRemoved++ }
    }
  }
  await cleanSeed('expenses')
  await cleanSeed('incomes')
  const upsertRecords = async (coll, rows, dateField, statKey) => {
    const existing = await db.collection(coll).where({ _openid: openid }).get()
    const haveIds = new Set(existing.data.map((r) => r.sourceId).filter(Boolean))
    const haveFp = new Set(existing.data.map((r) => `${r[dateField]}|${r.amount}|${r.note || ''}`))
    for (const row of rows || []) {
      const fp = `${row[dateField]}|${row.amount}|${row.note || ''}`
      if ((row.sourceId && haveIds.has(row.sourceId)) || haveFp.has(fp)) { stats[statKey].skip++; continue }
      await db.collection(coll).add({ data: { ...row, _openid: openid } })
      if (row.sourceId) haveIds.add(row.sourceId)
      haveFp.add(fp)
      stats[statKey].add++
    }
  }
  await upsertRecords('expenses', d.expenses, 'expenseDate', 'expenses')
  await upsertRecords('incomes', d.incomes, 'incomeDate', 'incomes')
  await upsertRecords('credit_payments', d.creditPayments, 'payDate', 'creditPayments')
  const upsertNamed = async (coll, rows, statKey) => {
    const existing = await db.collection(coll).where({ _openid: openid }).get()
    const have = new Set(existing.data.map((r) => r.name))
    for (const row of rows || []) {
      if (!row.name) continue
      if (have.has(row.name)) { stats[statKey].skip++; continue }
      await db.collection(coll).add({ data: { ...row, _openid: openid } })
      have.add(row.name)
      stats[statKey].add++
    }
  }
  await upsertNamed('wishes', d.wishes, 'wishes')
  for (const b of d.balances || []) {
    if (!b.accountType) continue
    const exist = await db.collection('balances').where({ _openid: openid, accountType: b.accountType }).get()
    const payload = { accountType: b.accountType, currentBalance: 0 }
    if (exist.data.length) await db.collection('balances').doc(exist.data[0]._id).update({ data: payload })
    else await db.collection('balances').add({ data: { ...payload, _openid: openid } })
    stats.balances.upsert++
  }
  return stats
}

// 豆包版真实账本迁移到指定用户（幂等）
async function migrateDoubao(openid) {
  const stats = await importDataset(openid, DOUBAO)
  const u = await db.collection('users').where({ _openid: openid }).get()
  if (u.data.length) await db.collection('users').doc(u.data[0]._id).update({ data: { doubaoMigrated: true, migratedAt: new Date() } })
  return stats
}
  return fail('not found: ' + path)
}
