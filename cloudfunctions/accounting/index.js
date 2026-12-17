// 云函数 accounting：统一路由入口，全部数据按 _openid 隔离
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

const SEED = require('./seed-data')
const DOUBAO = require('./doubao-data')

const COLLECTIONS = ['expenses', 'incomes', 'balances', 'credit_payments', 'wishes', 'users']
const ACCOUNT_KEYS = ['wechat', 'bank_card', 'bocom_credit', 'cgb_credit']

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

/* ---------------- 种子 ---------------- */
async function ensureSeeded(openid) {
  for (const c of ['expenses', 'incomes', 'balances']) {
    const r = await db.collection(c).where({ _openid: openid }).count()
    if (r.total > 0) return false
  }
  await importSeed(openid)
  return true
}
async function importSeed(openid) {
  const openidScope = { _openid: openid }
  for (const e of SEED.expenses) await db.collection('expenses').add({ data: { ...e, ...openidScope } })
  for (const i of SEED.incomes) await db.collection('incomes').add({ data: { ...i, ...openidScope } })
  for (const b of SEED.balances) await db.collection('balances').add({ data: { ...b, ...openidScope } })
}
async function resetSeed(openid) {
  for (const c of ['expenses', 'incomes', 'balances', 'credit_payments', 'wishes']) {
    const r = await db.collection(c).where({ _openid: openid }).get()
    for (const row of r.data) await db.collection(c).doc(row._id).remove()
  }
  await importSeed(openid)
  return SEED.expenses.length
}

/* ---------------- 余额计算 ---------------- */
async function computeBalances(openid) {
  const balRes = await db.collection('balances').where({ _openid: openid }).get()
  const balMap = {}
  balRes.data.forEach((b) => (balMap[b.accountType] = b))

  const agg = {}
  ACCOUNT_KEYS.forEach((k) => (agg[k] = { expense: 0, income: 0, payOut: 0, payIn: 0 }))

  const expRes = await db.collection('expenses').where({ _openid: openid }).field({ accountType: true, amount: true }).get()
  expRes.data.forEach((e) => { if (agg[e.accountType]) agg[e.accountType].expense += num(e.amount) })

  const incRes = await db.collection('incomes').where({ _openid: openid }).field({ accountType: true, amount: true }).get()
  incRes.data.forEach((i) => { if (agg[i.accountType]) agg[i.accountType].income += num(i.amount) })

  const payRes = await db.collection('credit_payments').where({ _openid: openid }).field({ cardType: true, sourceAccount: true, amount: true }).get()
  payRes.data.forEach((p) => {
    if (agg[p.sourceAccount]) agg[p.sourceAccount].payOut += num(p.amount)
    if (agg[p.cardType]) agg[p.cardType].payIn += num(p.amount)
  })

  return ACCOUNT_KEYS.map((k) => {
    const a = agg[k]
    return {
      id: balMap[k] ? balMap[k]._id : k,
      accountType: k,
      currentBalance: money(a.income - a.expense - a.payOut + a.payIn),
    }
  })
}

/* ---------------- 主入口 ---------------- */
exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const openid = OPENID
  const path = event.path || ''
  const body = event.body || {}
  const method = body._method || (event.method ? String(event.method).toUpperCase() : 'GET')

  try {
    await ensureSeeded(openid)
  } catch (e) {
    // 种子失败不阻断，继续走只读接口
  }

  const seg = path.replace(/^\//, '').split('/')
  // seg: [api, resource, ...rest]
  if (seg[0] !== 'api') return fail('bad path')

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

/* ---- 数据导入（豆包版迁移 / 备份恢复），按 sourceId 去重合并 ---- */
  if (seg[1] === 'import') {
    const d = body.data || body
    const stats = { expenses: { add: 0, skip: 0 }, incomes: { add: 0, skip: 0 }, balances: { upsert: 0 }, creditPayments: { add: 0, skip: 0 }, wishes: { add: 0, skip: 0 }, seedRemoved: 0 }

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
        await db.collection(coll).add({ data: { ...row, _openid: openid } })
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
        await db.collection(coll).add({ data: { ...row, _openid: openid } })
        have.add(row.name)
        stats[statKey].add++
      }
    }
    await upsertNamed('wishes', d.wishes, 'wishes')

    // 余额：按 accountType upsert（导入的是最新快照，直接覆盖）
    for (const b of d.balances || []) {
      if (!b.accountType) continue
      const exist = await db.collection('balances').where({ _openid: openid, accountType: b.accountType }).get()
      const payload = { accountType: b.accountType }
      if (exist.data.length) await db.collection('balances').doc(exist.data[0]._id).update({ data: payload })
      else await db.collection('balances').add({ data: { ...payload, _openid: openid } })
      stats.balances.upsert++
    }

    return ok({ imported: true, stats })
  }

  /* ---- 公共测试 mock（未登录用户看） ---- */
  if (seg[1] === 'public-mock') {
    const expenses = [
      { amount: 1, category: 'transport', note: '测试-公交刷卡', expenseDate: '2026-09-19', accountType: 'cgb_credit', createdAt: '2026-09-19T08:45:04+08:00' },
      { amount: 4.5, category: 'transport', note: '测试-共享单车', expenseDate: '2026-09-19', accountType: 'cgb_credit', createdAt: '2026-09-19T08:45:02+08:00' },
      { amount: 8, category: 'transport', note: '测试-公交乘车', expenseDate: '2026-09-19', accountType: 'wechat', createdAt: '2026-09-19T08:45:00+08:00' },
      { amount: 22.71, category: 'snack', note: '测试-卤味零食', expenseDate: '2026-09-18', accountType: 'wechat', createdAt: '2026-09-18T18:24:26+08:00' },
      { amount: 19.9, category: 'entertainment', note: '测试-网咖上网', expenseDate: '2026-09-18', accountType: 'wechat', createdAt: '2026-09-18T15:20:22+08:00' },
      { amount: 25.8, category: 'daily', note: '测试-日用品采购', expenseDate: '2026-09-18', accountType: 'wechat', createdAt: '2026-09-18T10:46:49+08:00' },
      { amount: 9.5, category: 'snack', note: '测试-泡面加餐', expenseDate: '2026-09-18', accountType: 'wechat', createdAt: '2026-09-18T08:22:04+08:00' },
      { amount: 26, category: 'daily', note: '测试-桶装水', expenseDate: '2026-09-18', accountType: 'wechat', createdAt: '2026-09-18T08:22:02+08:00' },
      { amount: 10, category: 'food', note: '测试-早餐', expenseDate: '2026-09-18', accountType: 'wechat', createdAt: '2026-09-18T08:22:00+08:00' },
      { amount: 1, category: 'transport', note: '测试-公交刷卡(次日)', expenseDate: '2026-09-18', accountType: 'cgb_credit', createdAt: '2026-09-18T08:21:50+08:00' },
      { amount: 8, category: 'transport', note: '测试-城际班车', expenseDate: '2026-09-18', accountType: 'wechat', createdAt: '2026-09-18T06:57:04+08:00' },
      { amount: 2.5, category: 'transport', note: '测试-共享单车(夜)', expenseDate: '2026-09-18', accountType: 'cgb_credit', createdAt: '2026-09-18T06:56:29+08:00' },
      { amount: 8, category: 'snack', note: '测试-板面加卤', expenseDate: '2026-09-17', accountType: 'wechat', createdAt: '2026-09-17T23:06:01+08:00' },
      { amount: 15, category: 'snack', note: '测试-小酒饮品', expenseDate: '2026-09-17', accountType: 'wechat', createdAt: '2026-09-17T23:05:26+08:00' },
      { amount: 29.9, category: 'daily', note: '测试-沐浴露囤货', expenseDate: '2026-09-17', accountType: 'wechat', createdAt: '2026-09-17T16:24:06+08:00' },
      { amount: 29.9, category: 'daily', note: '测试-香皂', expenseDate: '2026-09-17', accountType: 'wechat', createdAt: '2026-09-17T16:23:40+08:00' },
      { amount: 25.9, category: 'electronics', note: '测试-充电器', expenseDate: '2026-09-17', accountType: 'wechat', createdAt: '2026-09-17T15:19:30+08:00' },
      { amount: 10, category: 'snack', note: '测试-果汁饮料', expenseDate: '2026-09-17', accountType: 'wechat', createdAt: '2026-09-17T15:18:27+08:00' },
      { amount: 6, category: 'snack', note: '测试-可乐', expenseDate: '2026-09-16', accountType: 'wechat', createdAt: '2026-09-17T15:20:42+08:00' },
      { amount: 16, category: 'snack', note: '测试-小酒饮品', expenseDate: '2026-09-16', accountType: 'wechat', createdAt: '2026-09-17T15:20:00+08:00' },
    ].map((e, i) => ({ ...e, _id: 'pub_exp_' + i }))
    const incomes = [
      { amount: 44, source: 'refund', note: '测试-充电器退款', incomeDate: '2026-09-17', accountType: 'wechat', createdAt: '2026-09-17T23:14:13+08:00', _id: 'pub_inc_1' },
    ]
    const balances = [
      { accountType: 'wechat', currentBalance: 1378.29 },
      { accountType: 'bank_card', currentBalance: 0 },
      { accountType: 'bocom_credit', currentBalance: 0 },
      { accountType: 'cgb_credit', currentBalance: 9 },
    ]
    // 简单 stats
    const monthTotal = expenses.reduce((s, e) => s + Number(e.amount), 0)
    const catMap = {}
    expenses.forEach(e => { catMap[e.category] = (catMap[e.category] || 0) + Number(e.amount) })
    const catList = Object.keys(catMap).map(k => ({ key: k, amount: catMap[k] }))
    const sevenDays = ['09-13','09-14','09-15','09-16','09-17','09-18','09-19'].map(d => ({ date: d, expense: '0.00' }))
    expenses.forEach(e => {
      const d = e.expenseDate.slice(5)
      const row = sevenDays.find(s => s.date === d)
      if (row) row.expense = (Number(row.expense) + Number(e.amount)).toFixed(2)
    })
    return ok({
      expenses, incomes, balances,
      wishes: [], creditPayments: [],
      stats: {
        monthExpense: monthTotal.toFixed(2),
        monthIncome: '44.00',
        categoryBreakdown: catList,
        sevenDays,
      },
    })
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
      const row = { name: body.name, targetAmount: num(body.targetAmount), savedAmount: num(body.savedAmount || 0), createdAt: new Date() }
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
    const payload = { accountType: b.accountType }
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
