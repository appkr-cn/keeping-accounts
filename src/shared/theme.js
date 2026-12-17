// 双主题状态与辅助：A 晴空蓝（home-A）、B 奶油黄（home-B）
// 主题只影响展示层（CSS 变量 + tabBar 颜色），不改动任何账本数据。
import { reactive } from 'vue'

export const THEME_LIST = [
  { key: 'a', name: '晴空蓝', short: 'A', desc: '蓝色渐变 · 轻盈清爽' },
  { key: 'b', name: '奶油黄', short: 'B', desc: '贴纸描边 · 温暖手账' }
]

const STORAGE_KEY = 'keeping_theme'

function readSavedTheme() {
  try {
    const v = uni.getStorageSync(STORAGE_KEY)
    if (v === 'a' || v === 'b') return v
  } catch (e) {}
  return 'a'
}

export const themeState = reactive({ current: readSavedTheme() })

export function themeName(key = themeState.current) {
  const t = THEME_LIST.find((x) => x.key === key)
  return t ? t.name : '晴空蓝'
}

export function themeShort(key = themeState.current) {
  const t = THEME_LIST.find((x) => x.key === key)
  return t ? t.short : 'A'
}

// 同步原生 tabBar 颜色（H5 / MP 通用；非 tab 页会静默失败）
export function applyTabBar(key = themeState.current) {
  try {
    const conf = key === 'b'
      ? { color: '#8c7b6b', selectedColor: '#2b2b2b', backgroundColor: '#fffdf6', borderStyle: 'black' }
      : { color: '#8a94a6', selectedColor: '#3b82f6', backgroundColor: '#ffffff', borderStyle: 'white' }
    uni.setTabBarStyle({ ...conf, fail() {} })
  } catch (e) {}
}

export function setTheme(key) {
  if (key !== 'a' && key !== 'b') return
  themeState.current = key
  try {
    uni.setStorageSync(STORAGE_KEY, key)
  } catch (e) {}
  applyTabBar(key)
}

export function toggleTheme() {
  setTheme(themeState.current === 'a' ? 'b' : 'a')
}

// ---------- 分类图标 / 色调辅助 ----------
const ICON_RULES = [
  { re: /零食|水果|甜|奶茶|雪糕|饮/, icon: '🍿' },
  { re: /餐|饭|食|菜|早|午|晚|外卖|咖啡|吃/, icon: '🍔' },
  { re: /日用|超市|购物|百货|生活/, icon: '🛍️' },
  { re: /交通|出行|车|地铁|公交|打车|加油/, icon: '🚌' },
  { re: /娱乐|游戏|电影|玩|休闲/, icon: '🎮' },
  { re: /工资|薪|奖金|兼职/, icon: '💼' },
  { re: /医疗|药|体检|看病/, icon: '💊' },
  { re: /衣|服饰|鞋|穿搭/, icon: '👕' },
  { re: /电子|数码|手机|电脑/, icon: '🎧' },
  { re: /宠物|猫|狗/, icon: '🐾' },
  { re: /退款|报销|返/, icon: '🧾' },
  { re: /其他|其它/, icon: '📦' }
]

// 按分类 key 兜底，再按名称关键词匹配，最后落到通用标签
const ICON_BY_KEY = {
  food: '🍔',
  transport: '🚌',
  snack: '🍿',
  daily: '🛍️',
  entertainment: '🎮',
  medical: '💊',
  clothes: '👕',
  electronics: '🎧',
  pet: '🐾',
  dining: '🍜',
  rent: '🏠',
  utility: '💡',
  telecom: '📱',
  study: '📚',
  sport: '🏃',
  travel: '✈️',
  gift: '🎁',
  insurance: '🛡️',
  other: '📦',
  bonus: '🎉',
  parttime: '💪',
  invest: '📈',
  redpacket: '🧧',
  reimburse: '🧾',
  interest: '🏦',
  salary: '💼',
  refund: '🧾'
}

export function catIcon(name, key) {
  if (key && ICON_BY_KEY[key]) return ICON_BY_KEY[key]
  const text = String(name || '')
  for (const rule of ICON_RULES) {
    if (rule.re.test(text)) return rule.icon
  }
  return '🏷️'
}

// 浅彩圆底 / 贴纸底色（A 低饱和柔彩，B 高一点饱和度的贴纸色）
const TONE_A = ['#e6f4ff', '#fff2dc', '#ece6ff', '#e4f8ec', '#ffe9f1', '#e0f5f8', '#fff0e0', '#e9ecff']
const TONE_B = ['#bfe3ff', '#ffe0a3', '#e3d7ff', '#d7f0c2', '#ffd6cc', '#c9eef5', '#ffd9b8', '#dfe3ff']

export function catTone(index, theme = themeState.current) {
  const pal = theme === 'b' ? TONE_B : TONE_A
  const i = ((Number(index) || 0) % pal.length + pal.length) % pal.length
  return pal[i]
}

// 按分类 key 稳定取色（列表页没有下标时使用）
export function catToneByKey(key, theme = themeState.current) {
  const s = String(key || '')
  let hash = 0
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) % 9973
  return catTone(hash, theme)
}

// 千分位金额文本（不含 ¥）
export function fmtMoney(v) {
  const n = Number(v || 0)
  const fixed = Math.abs(n).toFixed(2)
  const parts = fixed.split('.')
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return (n < 0 ? '-' : '') + intPart + '.' + parts[1]
}