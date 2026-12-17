// 豆包版（妙搭 web 版）真实账本迁移数据包
// 绑定手机号 18801112351 / 18801113351 时，由 migrateDoubao 幂等导入（按 sourceId / 指纹去重）
// 结构：expenses / incomes / balances / creditPayments / wishes
// 说明：本文件为数据包占位，真实豆包账本可在此填充后重新部署云函数；字段缺失不影响其他功能。
const DOUBAO = {
  expenses: [],
  incomes: [],
  balances: [
    { accountType: 'wechat' }
  ],
  creditPayments: [],
  wishes: [
    { name: '机械键盘', targetAmount: 600, savedAmount: 200 },
    { name: '周末旅行', targetAmount: 2000, savedAmount: 800 }
  ]
}

module.exports = DOUBAO
