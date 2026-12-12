// 全局配置
// 微信小程序云开发环境 ID
export const CLOUD_ENV = 'cloud1-d1gk29slr090379c3'
// 云函数名
export const FN_NAME = 'accounting'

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
  { key: 'other', name: '其他', color: '#94a3b8' }
]

// 收入来源
export const DEFAULT_INCOME_SOURCES = [
  { key: 'salary', name: '工资' },
  { key: 'refund', name: '退款' },
  { key: 'other', name: '其他' }
]

// 普通账户
export const DEFAULT_ACCOUNTS = [
  { key: 'wechat', name: '微信' },
  { key: 'bank_card', name: '银行卡' }
]

// 信用卡（还款到）
export const DEFAULT_CREDIT_CARDS = [
  { key: 'bocom_credit', name: '交通' },
  { key: 'cgb_credit', name: '广发' }
]

// 可编辑字典分组定义：管理页据此渲染，两端共用
export const META_GROUPS = [
  { key: 'expenseCategories', title: '支出分类', hasColor: true },
  { key: 'incomeSources', title: '收入来源' },
  { key: 'accounts', title: '普通账户' },
  { key: 'creditCards', title: '信用卡' }
]

const clone = (arr) => arr.map((x) => ({ ...x }))

// 生成一份全新默认字典（深拷贝，避免改动污染种子常量）
export function defaultMeta() {
  return {
    expenseCategories: clone(DEFAULT_EXPENSE_CATEGORIES),
    incomeSources: clone(DEFAULT_INCOME_SOURCES),
    accounts: clone(DEFAULT_ACCOUNTS),
    creditCards: clone(DEFAULT_CREDIT_CARDS)
  }
}

// 由当前字典构建查找映射，供记录页 / 首页 / 占比组件使用
export function metaMaps(meta) {
  const m = meta || {}
  const categoryMap = {}
  ;(m.expenseCategories || []).forEach((c) => { categoryMap[c.key] = c })
  const accountMap = {}
  ;(m.accounts || []).forEach((a) => { accountMap[a.key] = a.name })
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
export const ACCOUNTS = [...DEFAULT_ACCOUNTS, ...DEFAULT_CREDIT_CARDS]
export const CREDIT_CARDS = DEFAULT_CREDIT_CARDS
