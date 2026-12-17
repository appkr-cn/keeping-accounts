// 默认字典种子（与前端 shared/config.js 保持一致）
export const DEFAULT_META = {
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

export const META_GROUPS = ['expenseCategories', 'incomeSources', 'accounts', 'eWallets', 'creditCards']

export function cloneMeta(meta) {
  const base = JSON.parse(JSON.stringify(DEFAULT_META))
  const src = meta && typeof meta === 'object' ? meta : {}
  for (const key of META_GROUPS) {
    if (Array.isArray(src[key]) && src[key].length) base[key] = src[key]
  }
  return base
}

export function metaAccountKeys(meta) {
  const m = meta || DEFAULT_META
  return [
    ...(m.accounts || []).map((a) => a.key),
    ...(m.eWallets || []).map((a) => a.key),
    ...(m.creditCards || []).map((c) => c.key)
  ].filter(Boolean)
}