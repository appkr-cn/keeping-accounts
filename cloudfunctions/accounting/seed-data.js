// 新用户首次打开自动播种的测试数据（note 以「测试-」开头，首次导入真实数据时会被清除）
const SEED = {
  expenses: [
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
    { amount: 16, category: 'snack', note: '测试-小酒饮品', expenseDate: '2026-09-16', accountType: 'wechat', createdAt: '2026-09-17T15:20:00+08:00' }
  ],
  incomes: [
    { amount: 44, source: 'refund', note: '测试-充电器退款', incomeDate: '2026-09-17', accountType: 'wechat', createdAt: '2026-09-17T23:14:13+08:00' }
  ],
  balances: [
    { accountType: 'wechat' },
    { accountType: 'bank_card' },
    { accountType: 'bocom_credit' },
    { accountType: 'cgb_credit' }
  ]
}

module.exports = SEED
