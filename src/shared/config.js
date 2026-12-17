// 全局配置
// 微信小程序云开发环境 ID
export const CLOUD_ENV = 'cloud1-d1gk29slr090379c3'
// 云函数名
export const FN_NAME = 'accounting'
// 抖音云服务（laishangyibi）：内网 callContainer 调用会自动注入 x-tt-openid
export const DOUYIN_ENV_ID = 'env-5cB8EjAulP'
export const DOUYIN_SERVICE_ID = '1mnk6vsz2sjky'
// 抖音云默认外网访问域名（备用/调试用，公网访问不带用户身份）
export const DOUYIN_CLOUD_BASE = 'https://1mnk6vsz2sjky-env-5cB8EjAulP.service.douyincloud.run'
// 外部 HTTP 接口根地址（可在构建时通过 VITE_MP_HTTP_BASE 覆盖）
export const MP_HTTP_BASE = import.meta.env.VITE_MP_HTTP_BASE || DOUYIN_CLOUD_BASE

// ---------- 默认字典种子 ----------
// 说明：分类 / 账户等字典可在「设置 - 分类与账户管理」二级页增删改。
// H5 持久化到本地仓储；小程序端本轮占位返回默认值，云端同步待后续接入。

// 支出分类（带颜色）
export const DEFAULT_EXPENSE_CATEGORIES = [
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
]

// 收入来源
export const DEFAULT_INCOME_SOURCES = [
  { key: 'salary', name: '工资' },
  { key: 'bonus', name: '奖金' },
  { key: 'parttime', name: '兼职' },
  { key: 'invest', name: '理财收益' },
  { key: 'redpacket', name: '红包' },
  { key: 'reimburse', name: '报销' },
  { key: 'refund', name: '退款' },
  { key: 'interest', name: '利息' },
  { key: 'other', name: '其他' }
]

// 银行账户
export const DEFAULT_ACCOUNTS = [
  { key: 'bank_card', name: '银行卡' },
  { key: 'cmb', name: '招商银行' },
  { key: 'ccb', name: '建设银行' },
  { key: 'icbc', name: '工商银行' }
]

// 电子钱包
export const DEFAULT_EWALLETS = [
  { key: 'wechat', name: '微信' },
  { key: 'alipay', name: '支付宝' },
  { key: 'unionpay', name: '云闪付' },
  { key: 'ecny', name: '数字人民币' }
]

// 信用卡（还款到）
export const DEFAULT_CREDIT_CARDS = [
  { key: 'bocom_credit', name: '交通' },
  { key: 'cgb_credit', name: '广发' },
  { key: 'cmb_credit', name: '招商' },
  { key: 'citic_credit', name: '中信' },
  { key: 'pingan_credit', name: '平安' }
]

// 可编辑字典分组定义：管理页据此渲染，两端共用
export const META_GROUPS = [
  { key: 'expenseCategories', title: '支出分类', hasColor: true },
  { key: 'incomeSources', title: '收入来源' },
  { key: 'accounts', title: '银行账户' },
  { key: 'eWallets', title: '电子钱包' },
  { key: 'creditCards', title: '信用卡' }
]

// 合并账户字典（银行账户 + 电子钱包），供记账 / 余额 / 名称映射统一使用
export function allAccounts(meta) {
  const m = meta || {}
  return [...(m.accounts || []), ...(m.eWallets || [])]
}
const clone = (arr) => arr.map((x) => ({ ...x }))

// 生成一份全新默认字典（深拷贝，避免改动污染种子常量）
export function defaultMeta() {
  return {
    expenseCategories: clone(DEFAULT_EXPENSE_CATEGORIES),
    incomeSources: clone(DEFAULT_INCOME_SOURCES),
    accounts: clone(DEFAULT_ACCOUNTS),
    eWallets: clone(DEFAULT_EWALLETS),
    creditCards: clone(DEFAULT_CREDIT_CARDS)
  }
}

// 由当前字典构建查找映射，供记录页 / 首页 / 占比组件使用
export function metaMaps(meta) {
  const m = meta || {}
  const categoryMap = {}
  ;(m.expenseCategories || []).forEach((c) => { categoryMap[c.key] = c })
  const accountMap = {}
  allAccounts(m).forEach((a) => { accountMap[a.key] = a.name })
  ;(m.creditCards || []).forEach((c) => { accountMap[c.key] = `${c.name}信用卡` })
  const sourceMap = {}
  ;(m.incomeSources || []).forEach((s) => { sourceMap[s.key] = s.name })
  const cardMap = {}
  ;(m.creditCards || []).forEach((c) => { cardMap[c.key] = c.name })
  return { categoryMap, accountMap, sourceMap, cardMap }
}

// ---------- 旧别名兼容（新代码请使用上面的默认常量与 defaultMeta） ----------
export const EXPENSE_CATEGORIES = DEFAULT_EXPENSE_CATEGORIES
export const INCOME_SOURCES = DEFAULT_INCOME_SOURCES
export const ACCOUNTS = [...DEFAULT_ACCOUNTS, ...DEFAULT_EWALLETS, ...DEFAULT_CREDIT_CARDS]
export const CREDIT_CARDS = DEFAULT_CREDIT_CARDS
