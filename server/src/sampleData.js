// 微信小程序示例账本：与 H5（server/src/db.js loadSample）保持同一套示例数据
// 日期按北京时间动态生成，保证首页、记录页、账户页、愿望页在本月都能完整展示
const pad = (n) => String(n).padStart(2, '0')
// 示例数据结构版本：变更示例数据时递增，云函数会自动把旧示例数据迁移到本版本
const SAMPLE_VERSION = 2

function makeDates() {
  const cst = new Date(Date.now() + 8 * 3600 * 1000)
  const todayUtc = Date.UTC(cst.getUTCFullYear(), cst.getUTCMonth(), cst.getUTCDate())
  const ds = (offset) => {
    const d = new Date(todayUtc - offset * 86400000)
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
  }
  const monthDay = (monthOffset, day) => {
    const d = new Date(Date.UTC(cst.getUTCFullYear(), cst.getUTCMonth() + monthOffset, day))
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
  }
  return { ds, cur: (day) => monthDay(0, day), prev: (day) => monthDay(-1, day), ym: `${cst.getUTCFullYear()}-${pad(cst.getUTCMonth() + 1)}` }
}

function buildSampleData() {
  const { ds, cur, prev, ym } = makeDates()

  // 与 H5 loadSample 完全一致的支出示例
  const expenseRows = [
    // 食材
    { amount: 12.5, category: 'food', note: '早餐豆浆油条', accountType: 'wechat', expenseDate: ds(0) },
    { amount: 38.6, category: 'food', note: '超市买菜', accountType: 'wechat', expenseDate: ds(0) },
    { amount: 22.0, category: 'food', note: '午餐黄焖鸡', accountType: 'wechat', expenseDate: ds(1) },
    { amount: 15.8, category: 'food', note: '水果苹果香蕉', accountType: 'bank_card', expenseDate: ds(2) },
    { amount: 46.0, category: 'food', note: '晚餐火锅食材', accountType: 'wechat', expenseDate: ds(4) },
    // 交通
    { amount: 4.0, category: 'transport', note: '公交地铁', accountType: 'wechat', expenseDate: ds(1) },
    { amount: 18.0, category: 'transport', note: '公交地铁', accountType: 'bank_card', expenseDate: ds(3) },
    { amount: 26.0, category: 'transport', note: '打车回家', accountType: 'wechat', expenseDate: ds(5) },
    // 零食
    { amount: 6.0, category: 'snack', note: '便利店饮料', accountType: 'wechat', expenseDate: ds(0) },
    { amount: 19.9, category: 'snack', note: '奶茶一杯', accountType: 'wechat', expenseDate: ds(2) },
    { amount: 28.5, category: 'snack', note: '坚果零食大礼包', accountType: 'wechat', expenseDate: ds(6) },
    // 日用品
    { amount: 25.8, category: 'daily', note: '纸巾洗衣液', accountType: 'wechat', expenseDate: ds(2) },
    { amount: 32.0, category: 'daily', note: '洗发水沐浴露', accountType: 'bank_card', expenseDate: ds(5) },
    { amount: 15.0, category: 'daily', note: '垃圾袋电池', accountType: 'wechat', expenseDate: ds(8) },
    // 娱乐
    { amount: 45.0, category: 'entertainment', note: '电影票一张', accountType: 'wechat', expenseDate: ds(3) },
    { amount: 30.0, category: 'entertainment', note: '视频会员月卡', accountType: 'wechat', expenseDate: ds(6) },
    { amount: 68.0, category: 'entertainment', note: 'KTV唱歌', accountType: 'wechat', expenseDate: ds(9) },
    // 医疗
    { amount: 36.5, category: 'medical', note: '感冒药', accountType: 'wechat', expenseDate: ds(4) },
    { amount: 120.0, category: 'medical', note: '口腔门诊挂号', accountType: 'bank_card', expenseDate: ds(10) },
    // 衣服
    { amount: 159.0, category: 'clothes', note: '纯棉T恤', accountType: 'bank_card', expenseDate: ds(7) },
    { amount: 49.0, category: 'clothes', note: '袜子两双', accountType: 'wechat', expenseDate: ds(9) },
    // 电子产品
    { amount: 89.0, category: 'electronics', note: '手机充电器', accountType: 'bank_card', expenseDate: ds(8) },
    { amount: 29.9, category: 'electronics', note: '数据线一条', accountType: 'wechat', expenseDate: ds(11) },
    // 宠物
    { amount: 45.0, category: 'pet', note: '猫粮猫砂', accountType: 'wechat', expenseDate: ds(6) },
    { amount: 18.0, category: 'pet', note: '宠物小零食', accountType: 'wechat', expenseDate: ds(12) },
    // 其他
    { amount: 20.0, category: 'other', note: '理发', accountType: 'wechat', expenseDate: ds(10) },
    // 新增分类示例
    { amount: 32.0, category: 'dining', note: '外卖午餐', accountType: 'alipay', expenseDate: ds(0) },
    { amount: 88.0, category: 'dining', note: '朋友聚餐', accountType: 'wechat', expenseDate: ds(4) },
    { amount: 1500.0, category: 'rent', note: '本月房租', accountType: 'bank_card', expenseDate: ds(3) },
    { amount: 126.5, category: 'utility', note: '电费水费', accountType: 'alipay', expenseDate: ds(6) },
    { amount: 39.0, category: 'telecom', note: '手机话费充值', accountType: 'wechat', expenseDate: ds(5) },
    { amount: 59.0, category: 'study', note: '买书两本', accountType: 'wechat', expenseDate: ds(7) },
    { amount: 120.0, category: 'sport', note: '健身房月卡', accountType: 'cmb', expenseDate: ds(9) },
    { amount: 260.0, category: 'travel', note: '周末周边游车票', accountType: 'bank_card', expenseDate: ds(11) },
    { amount: 200.0, category: 'gift', note: '朋友生日礼物', accountType: 'wechat', expenseDate: ds(12) },
    { amount: 180.0, category: 'insurance', note: '百万医疗险月缴', accountType: 'cmb', expenseDate: ds(8) },
    // 本月补充流水
    { amount: 15.0, category: 'food', note: '早餐包子豆浆', accountType: 'wechat', expenseDate: cur(1) },
    { amount: 28.5, category: 'daily', note: '超市抽纸洗衣袋', accountType: 'alipay', expenseDate: cur(1) },
    { amount: 35.0, category: 'dining', note: '工作午餐', accountType: 'alipay', expenseDate: cur(2) },
    { amount: 20.0, category: 'transport', note: '地铁公交通勤', accountType: 'bank_card', expenseDate: cur(3) },
    { amount: 66.8, category: 'food', note: '周末买菜', accountType: 'bank_card', expenseDate: cur(4) },
    { amount: 399.0, category: 'electronics', note: '蓝牙耳机', accountType: 'bocom_credit', expenseDate: cur(6) },
    { amount: 168.0, category: 'dining', note: '同事聚餐', accountType: 'cmb_credit', expenseDate: cur(9) },
    // 上月补充流水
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

  // 与 H5 loadSample 完全一致的收入示例
  const incomeRows = [
    { amount: 200, source: 'refund', note: '商品退款', accountType: 'wechat', incomeDate: ds(1) },
    { amount: 5000, source: 'salary', note: '本月工资', accountType: 'bank_card', incomeDate: ds(5) },
    { amount: 688, source: 'redpacket', note: '生日红包', accountType: 'wechat', incomeDate: ds(7) },
    { amount: 300, source: 'parttime', note: '周末兼职', accountType: 'wechat', incomeDate: ds(11) },
    { amount: 800, source: 'bonus', note: '季度绩效奖金', accountType: 'cmb', incomeDate: ds(4) },
    { amount: 126.5, source: 'reimburse', note: '差旅报销', accountType: 'alipay', incomeDate: ds(6) },
    { amount: 36.8, source: 'invest', note: '货币基金收益', accountType: 'alipay', incomeDate: ds(8) },
    { amount: 12.6, source: 'interest', note: '活期利息', accountType: 'bank_card', incomeDate: ds(10) },
    { amount: 120.0, source: 'other', note: '闲置转卖', accountType: 'alipay', incomeDate: cur(3) },
    { amount: 5200.0, source: 'salary', note: '11月工资', accountType: 'bank_card', incomeDate: prev(10) },
    { amount: 260.0, source: 'parttime', note: '周末兼职', accountType: 'wechat', incomeDate: prev(15) },
    { amount: 89.0, source: 'refund', note: '退货退款', accountType: 'alipay', incomeDate: prev(20) },
    { amount: 100.0, source: 'redpacket', note: '亲友红包', accountType: 'wechat', incomeDate: prev(26) }
  ]

  // 与 H5 loadSample 一致的信用卡还款示例
  const creditRows = [
    { amount: 800, cardType: 'bocom_credit', sourceAccount: 'bank_card', payDate: ds(3), note: '交通信用卡还款' },
    { amount: 100, cardType: 'cmb_credit', sourceAccount: 'alipay', payDate: cur(16), note: '招行信用卡部分还款' },
    { amount: 200, cardType: 'cgb_credit', sourceAccount: 'bank_card', payDate: prev(25), note: '广发信用卡还款' }
  ]

  // 与 H5 loadSample 一致的愿望示例
  const wishRows = [
    { name: '机械键盘', targetAmount: 600, savedAmount: 200, savedCount: 1, sourceAccount: 'wechat' },
    { name: '云南旅行基金', targetAmount: 5000, savedAmount: 1200, savedCount: 3, sourceAccount: 'bank_card' },
    { name: '降噪耳机', targetAmount: 1500, savedAmount: 450, savedCount: 2, sourceAccount: 'wechat' },
    { name: '拍立得相机', targetAmount: 899, savedAmount: 300, savedCount: 2, sourceAccount: 'alipay' }
  ]

  const withId = (rows, prefix) => rows.map((r, i) => ({ ...r, _id: `${prefix}_${i}` }))
  const expenses = withId(expenseRows.map((e) => ({ ...e, note: '示例-' + e.note, createdAt: `${e.expenseDate}T12:00:00+08:00`, isSample: true })), 'pub_exp')
  const incomes = withId(incomeRows.map((e) => ({ ...e, note: '示例-' + e.note, createdAt: `${e.incomeDate}T12:00:00+08:00`, isSample: true })), 'pub_inc')
  const creditPayments = withId(creditRows.map((e) => ({ ...e, note: '示例-' + e.note, createdAt: `${e.payDate}T12:00:00+08:00`, isSample: true })), 'pub_pay')
  const wishes = withId(wishRows.map((w, i) => ({ ...w, createdAt: `${ds(i)}T12:00:00+08:00`, isSample: true })), 'pub_wish')

  // 与 H5 loadSample 一致的初始余额
  const initial = {
    bank_card: 12000, cmb: 8500, ccb: 3000, icbc: 1500,
    wechat: 800, alipay: 1200, unionpay: 300, ecny: 200,
    bocom_credit: 0, cgb_credit: 0, cmb_credit: 0, citic_credit: 0, pingan_credit: 0
  }
  const agg = {}
  Object.keys(initial).forEach((k) => { agg[k] = 0 })
  expenses.forEach((e) => { if (agg[e.accountType] !== undefined) agg[e.accountType] -= Number(e.amount || 0) })
  incomes.forEach((i) => { if (agg[i.accountType] !== undefined) agg[i.accountType] += Number(i.amount || 0) })
  creditPayments.forEach((p) => {
    if (agg[p.sourceAccount] !== undefined) agg[p.sourceAccount] -= Number(p.amount || 0)
    if (agg[p.cardType] !== undefined) agg[p.cardType] += Number(p.amount || 0)
  })
  wishes.forEach((w) => { if (agg[w.sourceAccount] !== undefined) agg[w.sourceAccount] -= Number(w.savedAmount || 0) })
  const balances = Object.keys(initial).map((k) => ({ accountType: k, currentBalance: (initial[k] + agg[k]).toFixed(2) }))
  const initDate = prev(1)
  const now = new Date().toISOString()
  const initialBalances = Object.keys(initial).map((k) => ({
    accountType: k,
    amount: initial[k],
    balanceDate: initDate,
    createdAt: now,
    updatedAt: now,
    isSample: true
  }))
  const balanceHistory = Object.keys(initial).map((k) => ({
    _id: `pub_init_${k}`,
    accountType: k,
    kind: 'initial',
    amount: initial[k],
    initialAmount: initial[k],
    createdAt: `${initDate}T00:00:00+08:00`,
    isSample: true
  }))

  const monthExpenses = expenses.filter((e) => String(e.expenseDate || '').startsWith(ym))
  const monthIncomes = incomes.filter((i) => String(i.incomeDate || '').startsWith(ym))
  const monthExpense = monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0)
  const monthIncome = monthIncomes.reduce((s, i) => s + Number(i.amount || 0), 0)
  const catMap = {}
  monthExpenses.forEach((e) => { catMap[e.category] = (catMap[e.category] || 0) + Number(e.amount || 0) })
  const categoryBreakdown = Object.keys(catMap)
    .map((k) => ({ key: k, amount: Number(catMap[k].toFixed(2)) }))
    .sort((a, b) => b.amount - a.amount)

  const sevenDays = []
  for (let i = 6; i >= 0; i -= 1) {
    const d = ds(i)
    sevenDays.push({
      date: d.slice(5),
      expense: expenses.filter((e) => e.expenseDate === d).reduce((s, e) => s + Number(e.amount || 0), 0).toFixed(2)
    })
  }

  return {
    expenses, incomes, balances, creditPayments, wishes, initialBalances, balanceHistory,
    stats: {
      monthExpense: monthExpense.toFixed(2),
      monthIncome: monthIncome.toFixed(2),
      categoryBreakdown,
      sevenDays
    }
  }
}

export { buildSampleData, SAMPLE_VERSION }