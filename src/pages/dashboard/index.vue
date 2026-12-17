<template>
  <view class="page-wrap" :class="'theme-' + theme">
    <!-- 顶部 -->
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-row" :style="navStyle">
        <view class="brand">
          <view class="brand-name">来上亿笔</view>
        </view>
        <view class="nav-action">
          <view class="style-pill" @tap="onToggleTheme">
            <text class="style-emoji">{{ isB ? '🎨' : '☁️' }}</text>
            <text class="style-name">{{ themeLabel }}</text>
          </view>
          <view class="add-btn" @tap="openRecord">＋ 记一笔</view>
        </view>
      </view>
    </view>

    <view class="body">
      <!-- 示例数据提示条 -->
      <view v-if="hasSample" class="sample-tip" @tap="goMine">
        <text class="st-ico">🧪</text>
        <text class="st-text">当前为示例数据，可在「我的 → 数据管理」移除</text>
        <text class="st-link">去移除 ›</text>
      </view>

      <!-- Hero 主卡：账户总余额 + 三项统计 -->
      <view class="hero">
        <view class="hero-deco a"></view>
        <view class="hero-deco b"></view>
        <view class="hero-top">
          <view class="hero-label">
            <text>账户总余额</text>
            <text v-if="store.isMock" class="mock-tag">测试数据</text>
          </view>
          <view class="month-switch">
            <view class="ms-btn" :class="{ disabled: !canPrevMonth }" @tap.stop="prevMonth">‹</view>
            <text class="ms-label">{{ selectedMonthLabel }}</text>
            <view class="ms-btn" :class="{ disabled: !canNextMonth }" @tap.stop="nextMonth">›</view>
          </view>
        </view>
        <view class="hero-main">
          <view class="hero-left">
            <view class="hero-amount-wrap">
              <view class="hero-amount amount">
                <text class="hero-cur">¥</text>
                <text class="hero-int">{{ heroParts.int }}</text>
                <text class="hero-dec">.{{ heroParts.dec }}</text>
              </view>
            </view>
            <view class="hero-pill" @tap="goRecords">
              <text class="hero-pill-dot"></text>
              <text>{{ selectedBalance >= 0 ? monthPrefix + '结余' : monthPrefix + '超支' }} ¥{{ fmtMoney(Math.abs(selectedBalance)) }}</text>
            </view>
          </view>
          <view class="mascot">
            <image class="mascot-coin" :src="coinSrc" mode="aspectFit" />
          </view>
        </view>

        <view class="hero-stats">
          <view class="hs-cell">
            <view class="hs-ico ico-income">💰</view>
            <view class="hs-label">{{ monthPrefix }}收入</view>
            <view class="hs-val amount">¥{{ fmtMoney(selectedIncome) }}</view>
          </view>
          <view class="hs-cell">
            <view class="hs-ico ico-expense">🧾</view>
            <view class="hs-label">{{ monthPrefix }}支出</view>
            <view class="hs-val amount">¥{{ fmtMoney(selectedExpense) }}</view>
          </view>
          <view class="hs-cell">
            <view class="hs-ico ico-balance">🐷</view>
            <view class="hs-label">{{ monthPrefix }}结余</view>
            <view class="hs-val amount">¥{{ fmtMoney(selectedBalance) }}</view>
          </view>
        </view>
      </view>

      <!-- 快捷分类（底部合并支出分类堆叠图） -->
      <view class="quick-card card">
        <view class="quick-grid">
          <view class="quick-item" v-for="c in quickCats" :key="c.key" @tap="goRecords">
            <view class="quick-ico" :style="{ background: c.tone }">{{ c.icon }}</view>
            <view class="quick-name">{{ c.name }}</view>
            <view class="quick-amt amount" :style="{ color: c.amtColor }">{{ c.text }}</view>
          </view>
        </view>
      </view>

      <!-- 近 7 天支出 -->
      <view class="sec-card card">
        <view class="sec-head">
          <view class="sec-title">近 7 天支出</view>
          <view class="sec-tag">趋势</view>
        </view>
        <view class="bars">
          <view class="bar-col" v-for="(d, i) in sevenDays" :key="i">
            <view class="bar-val amount">{{ Number(d.expense) > 0 ? Number(d.expense).toFixed(0) : '' }}</view>
            <view class="bar-track">
              <view class="bar-fill" :style="{ height: barH(d.expense) + '%' }"></view>
            </view>
            <view class="bar-date">{{ d.date }}</view>
          </view>
        </view>
      </view>

      <!-- 最近记录 -->
      <view class="recent-card card">
        <view class="sec-head">
          <view class="sec-title">最近记录</view>
          <view class="sec-more" @tap="goRecords">全部账单 ›</view>
        </view>
        <view v-if="recentList.length" class="recent-list">
          <view class="recent-item" v-for="r in recentList" :key="r.id" @tap="goRecords">
            <view class="recent-ico" :style="{ background: r.tone }">{{ r.icon }}</view>
            <view class="recent-info">
              <view class="recent-name">{{ r.title }}</view>
              <view class="recent-sub">{{ r.sub }}</view>
            </view>
            <view class="recent-amt amount" :class="r.kind === 'income' ? 'is-income' : 'is-expense'">
              {{ r.kind === 'income' ? '+' : '-' }}¥{{ fmtMoney(r.amount) }}
            </view>
          </view>
        </view>
        <view v-else class="recent-empty">{{ activeYm === ym ? '还没有记录' : '该月还没有记录' }}，点一下「记一笔」开始吧</view>
        <view v-if="isB && recentList.length" class="more-pill" @tap="goRecords">查看更多记录 ∨</view>
      </view>

      <!-- 底部：A 提示条 -->
      <view v-if="!isB" class="foot-hint" @tap="goRecords">
        <view class="fh-left">
          <text class="fh-emoji">📒</text>
          <view>
            <view class="fh-title">{{ activeYm === ym ? '本月' : monthPrefix }}已记账 {{ monthCount }} 笔</view>
          </view>
        </view>
        <text class="fh-arrow">→</text>
      </view>
    </view>

    <!-- 底部导航（H5 自绘，跟随双主题） -->
    <!-- #ifdef H5 -->
    <app-tabbar active="home" />
    <!-- #endif -->

    <!-- 记一笔弹窗 -->
    <record-dialog
      :show="recordShow"
      :wish-list="store.wishes"
      @close="recordShow = false"
      @saved="onSaved"
    />
  </view>
</template>

<script>
// #ifdef H5
import { store, loadAll, requireLogin } from '@/h5/store.h5.js'
// #endif
// #ifdef MP-WEIXIN
import { store, loadAll, requireLogin } from '@/mp/store.mp.js'
// #endif
import { metaMaps } from '@/shared/config.js'
import { ledgerHasSampleData } from '@/shared/state.js'
import { getNav } from '@/shared/nav.js'
import {
  themeState,
  setTheme,
  themeName,
  catIcon,
  catTone,
  fmtMoney
} from '@/shared/theme.js'
import RecordDialog from '@/components/record-dialog.vue'
// #ifdef H5
import AppTabbar from '@/components/app-tabbar.vue'
// #endif

const components = { RecordDialog }
// #ifdef H5
components.AppTabbar = AppTabbar
// #endif

const AMT_DARK_A = ['#2f7ad6', '#c2811f', '#7a5cd6', '#2f9e63', '#c94f8a', '#2090a6']

// 分类外框底色：与堆叠图同源取分类色，A 用半透明浅底，B 与白色混合成奶油浅底
function toneFromColor(hex, isB) {
  const m = /^#([0-9a-fA-F]{6})$/.exec(String(hex || ''))
  if (!m) return ''
  const n = parseInt(m[1], 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  if (isB) {
    const mix = (v) => Math.round(v + (255 - v) * 0.58)
    return 'rgb(' + mix(r) + ', ' + mix(g) + ', ' + mix(b) + ')'
  }
  return 'rgba(' + r + ', ' + g + ', ' + b + ', 0.16)'
}

export default {
  components,
  data() {
    return {
      store,
      statusBarStyle: '',
      navStyle: '',
      recordShow: false,
      selectedYm: ''
    }
  },
  computed: {
    maps() { return metaMaps(this.store.meta) },
    theme() { return themeState.current },
    isB() { return this.theme === 'b' },
    hasSample() { return ledgerHasSampleData() },
    themeLabel() { return themeName(this.theme) },
    selectedExpenses() {
      const ym = this.activeYm
      return (this.store.expenses || []).filter((e) => String(e.expenseDate || '').slice(0, 7) === ym)
    },
    selectedIncomes() {
      const ym = this.activeYm
      return (this.store.incomes || []).filter((it) => String(it.incomeDate || '').slice(0, 7) === ym)
    },
    sevenDays() {
      const [y, m] = this.activeYm.split('-').map(Number)
      const today = new Date()
      const isCur = this.activeYm === this.ym
      const end = isCur ? new Date(today.getFullYear(), today.getMonth(), today.getDate()) : new Date(y, m, 0)
      const list = []
      for (let i = 6; i >= 0; i -= 1) {
        const dt = new Date(end)
        dt.setDate(end.getDate() - i)
        const ds = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0')
        let expense = 0
        this.selectedExpenses.forEach((e) => { if (e.expenseDate === ds) expense += Number(e.amount || 0) })
        list.push({ date: ds.slice(5), expense: expense.toFixed(2) })
      }
      return list
    },
    maxExp() {
      let m = 0
      this.sevenDays.forEach((d) => { m = Math.max(m, Number(d.expense || 0)) })
      return m || 1
    },
    monthBalance() {
      return Number(this.store.stats.monthIncome || 0) - Number(this.store.stats.monthExpense || 0)
    },
    activeYm() {
      return this.selectedYm || this.ym
    },
    canPrevMonth() { return true },
    canNextMonth() { return this.activeYm < this.ym },
    selectedMonthLabel() {
      const [y, m] = this.activeYm.split('-')
      return y + '年' + Number(m) + '月'
    },
    monthPrefix() {
      if (this.activeYm === this.ym) return '本月'
      return Number(this.activeYm.split('-')[1]) + '月'
    },
    selectedExpense() {
      const ym = this.activeYm
      return (this.store.expenses || [])
        .filter((e) => String(e.expenseDate || '').slice(0, 7) === ym)
        .reduce((n, e) => n + Number(e.amount || 0), 0)
    },
    selectedIncome() {
      const ym = this.activeYm
      return (this.store.incomes || [])
        .filter((it) => String(it.incomeDate || '').slice(0, 7) === ym)
        .reduce((n, it) => n + Number(it.amount || 0), 0)
    },
    selectedBalance() {
      return this.selectedIncome - this.selectedExpense
    },
    coinSrc() {
      return '/static/mascot-dog.png'
    },
    heroParts() {
      const s = fmtMoney(this.store.totalBalance)
      const idx = s.lastIndexOf('.')
      if (idx < 0) return { int: s, dec: '00' }
      return { int: s.slice(0, idx), dec: s.slice(idx + 1) }
    },
    ym() {
      const d = new Date()
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
    },
    monthCount() {
      return this.selectedExpenses.length + this.selectedIncomes.length
    },
    selectedCategoryBreakdown() {
      const cats = (this.store.meta && this.store.meta.expenseCategories) || []
      const agg = {}
      this.selectedExpenses.forEach((e) => {
        const k = e.category || 'other'
        agg[k] = (agg[k] || 0) + Number(e.amount || 0)
      })
      const validKeys = new Set(cats.map((c) => c.key))
      const other = cats.find((c) => c.key === 'other')
      Object.keys(agg).forEach((k) => {
        if (!validKeys.has(k) && other) {
          agg.other = (agg.other || 0) + agg[k]
          delete agg[k]
        }
      })
      return cats.filter((c) => agg[c.key]).map((c) => ({
        key: c.key,
        name: c.name,
        color: c.color,
        amount: Number(agg[c.key].toFixed(2))
      }))
    },
    quickCats() {
      const cats = (this.store.meta && this.store.meta.expenseCategories) || []
      const bd = this.selectedCategoryBreakdown || []
      const amtMap = {}
      bd.forEach((b) => { amtMap[b.key] = Number(b.amount || 0) })
      const list = cats.slice(0, 5).map((c, i) => {
        const amt = amtMap[c.key] || 0
        return {
          key: c.key,
          name: c.name,
          icon: catIcon(c.name, c.key),
          tone: toneFromColor(c.color, this.isB) || catTone(i, this.theme),
          text: amt > 0 ? '-¥' + amt.toFixed(2) : '—',
          amtColor: this.isB ? '#7a6c5b' : AMT_DARK_A[i % AMT_DARK_A.length]
        }
      })
      list.push({
        key: '__all',
        name: '全部',
        icon: '✳️',
        tone: catTone(5, this.theme),
        text: '共 ' + this.monthCount + ' 笔',
        amtColor: this.isB ? '#7a6c5b' : '#64748b'
      })
      return list
    },
    recentList() {
      const catMap = this.maps.categoryMap || {}
      const srcMap = this.maps.sourceMap || {}
      const accMap = this.maps.accountMap || {}
      const cats = (this.store.meta && this.store.meta.expenseCategories) || []
      const catIdx = {}
      cats.forEach((c, i) => { catIdx[c.key] = i })
      const exps = this.selectedExpenses.map((e) => {
        const cconf = catMap[e.category]
        const cname = (cconf && cconf.name) || e.category || '支出'
        const subParts = []
        if (e.expenseDate) subParts.push(e.expenseDate)
        subParts.push(cname)
        if (accMap[e.accountType]) subParts.push(accMap[e.accountType])
        return {
          id: 'e_' + e._id,
          kind: 'expense',
          title: e.note || cname,
          sub: subParts.join(' · '),
          amount: Number(e.amount || 0),
          icon: catIcon(cname, e.category),
          tone: catTone(catIdx[e.category] || 0, this.theme),
          sortKey: String(e.createdAt || e.expenseDate || '')
        }
      })
      const incs = this.selectedIncomes.map((it) => {
        const sname = srcMap[it.source] || it.source || '收入'
        const subParts = []
        if (it.incomeDate) subParts.push(it.incomeDate)
        subParts.push(sname)
        return {
          id: 'i_' + it._id,
          kind: 'income',
          title: it.note || sname,
          sub: subParts.join(' · '),
          amount: Number(it.amount || 0),
          icon: catIcon(sname, it.source),
          tone: catTone(6, this.theme),
          sortKey: String(it.createdAt || it.incomeDate || '')
        }
      })
      return exps.concat(incs)
        .sort((a, b) => (a.sortKey < b.sortKey ? 1 : a.sortKey > b.sortKey ? -1 : 0))
        .slice(0, 5)
    }
  },
  onLoad() {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navStyle = 'height:' + nav.navBar + 'px;padding-right:' + nav.menuRight + 'px'
    loadAll()
  },
  onShow() {
    if (this.store.recordsYm && this.store.recordsYm <= this.ym) this.selectedYm = this.store.recordsYm
    if (this.store.ready) loadAll()
  },
  onPullDownRefresh() {
    loadAll(true).then(() => uni.stopPullDownRefresh())
  },
  methods: {
    fmtMoney,
    fmt: (v) => Number(v || 0).toFixed(2),
    accName(k) { const m = this.maps.accountMap; return m[k] || k },
    accIcon(k) {
      if (k === 'wechat') return '💬'
      if (k === 'alipay') return '🅿️'
      if (k === 'unionpay') return '📲'
      if (k === 'ecny') return '🪙'
      if (k === 'cash') return '💵'
      if (String(k || '').indexOf('credit') >= 0) return '💳'
      return '🏦'
    },
    barH(v) {
      const n = Number(v || 0)
      return Math.max(n > 0 ? 8 : 0, Math.round((n / this.maxExp) * 100))
    },
    shiftMonth(delta) {
      const [y, m] = this.activeYm.split('-').map(Number)
      const d = new Date(y, m - 1 + delta, 1)
      const next = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
      if (next > this.ym) return
      this.selectedYm = next
      this.store.recordsYm = next
    },
    prevMonth() {
      this.shiftMonth(-1)
    },
    nextMonth() {
      if (!this.canNextMonth) return
      this.shiftMonth(1)
    },
    onToggleTheme() {
      setTheme(this.theme === 'a' ? 'b' : 'a')
    },
    goRecords() {
      uni.switchTab({ url: '/pages/records/index' })
    },
    goMine() {
      uni.switchTab({ url: '/pages/mine/index' })
    },
    goAccounts() {
      uni.switchTab({ url: '/pages/accounts/index' })
    },
    openRecord() {
      if (!requireLogin()) return
      this.recordShow = true
    },
    onSaved() {
      this.recordShow = false
      loadAll(true)
    }
  }
}
</script>

<style lang="scss" scoped>
.page-wrap {
  padding-bottom: calc(180rpx + env(safe-area-inset-bottom));
}

/* ---------- 顶部 ---------- */
.top {
  padding: 24rpx $sp-6 0;
}
.nav-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}
.brand {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.brand-name {
  font-size: 40rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
  line-height: 1.2;
  letter-spacing: 1rpx;
}
.theme-b .brand-name {
  color: #2b2b2b;
  font-weight: 800;
  letter-spacing: 1rpx;
}
.brand-sub {
  margin-top: 4rpx;
  font-size: 24rpx;
  color: var(--text-sub, $text-sub);
  white-space: nowrap;
}
.theme-b .brand-sub {
  color: #7a6c5b;
  font-weight: 600;
}
.nav-action {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12rpx;
  flex-shrink: 0;
}
.style-pill {
  display: flex;
  align-items: center;
  gap: 6rpx;
  height: 58rpx;
  padding: 0 18rpx;
  border-radius: 999rpx;
  background: var(--card, $card);
  color: var(--text-main, $text-main);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-soft, none);
  font-size: 24rpx;
  font-weight: 700;
  white-space: nowrap;
}
.style-emoji {
  font-size: 24rpx;
  line-height: 1;
}
.add-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 58rpx;
  padding: 0 22rpx;
  border-radius: 999rpx;
  background: var(--primary-btn-bg, $brand);
  color: var(--primary-btn-text, #fff);
  font-size: 24rpx;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: var(--shadow-soft, none);
}

.body {
  padding: 0 $sp-6;
  margin-top: 20rpx;
}

/* ---------- 示例数据提示条 ---------- */
.sample-tip {
  display: flex;
  align-items: center;
  gap: 10rpx;
  margin-bottom: 20rpx;
  padding: 16rpx 22rpx;
  border-radius: var(--radius-sub, 24rpx);
  background: var(--brand-soft, #e3f0ff);
  color: var(--brand-text, #2563eb);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-soft, none);
  font-size: 24rpx;
}
.st-ico {
  font-size: 26rpx;
  line-height: 1;
  flex-shrink: 0;
}
.st-text {
  flex: 1;
  min-width: 0;
  font-weight: 600;
  line-height: 1.4;
}
.st-link {
  flex-shrink: 0;
  font-weight: 800;
  white-space: nowrap;
}

/* ---------- Hero 主卡 ---------- */
.hero {
  position: relative;
  overflow: hidden;
  padding: 34rpx 30rpx 28rpx;
  border-radius: var(--radius-card, $radius-card);
  background: var(--hero-bg);
  color: var(--hero-text);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, none);
}
.theme-b .hero { box-shadow: none; }
.hero-deco {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}
.hero-deco.a {
  width: 320rpx;
  height: 320rpx;
  right: -110rpx;
  top: -140rpx;
  background: rgba(255, 255, 255, 0.14);
}
.hero-deco.b {
  width: 200rpx;
  height: 200rpx;
  right: 70rpx;
  bottom: -110rpx;
  background: rgba(255, 255, 255, 0.1);
}
.theme-b .hero-deco.a {
  background: rgba(255, 200, 61, 0.35);
}
.theme-b .hero-deco.b {
  background: rgba(255, 255, 255, 0.5);
}
.hero-top {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}
.month-switch {
  display: flex;
  align-items: center;
  gap: 4rpx;
  height: 52rpx;
  padding: 0 8rpx;
  border-radius: 999rpx;
  background: var(--hero-pill-bg);
  color: var(--hero-pill-text);
  flex-shrink: 0;
}
.theme-b .month-switch {
  border: none;
  box-shadow: none;
}
.ms-btn {
  width: 40rpx;
  height: 40rpx;
  line-height: 36rpx;
  text-align: center;
  border-radius: 50%;
  font-size: 30rpx;
  font-weight: 800;
  &.disabled {
    opacity: 0.3;
  }
}
.ms-label {
  min-width: 132rpx;
  text-align: center;
  font-size: 24rpx;
  font-weight: 800;
  white-space: nowrap;
}
.hero-main {
  position: relative;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 12rpx;
  margin-top: 12rpx;
  min-height: 208rpx;
}
.hero-left {
  min-width: 0;
  flex: 1;
  align-self: stretch;
  display: flex;
  flex-direction: column;
}
.hero-amount-wrap {
  flex: 1;
  display: flex;
  align-items: center;
}
.hero-label {
  display: flex;
  align-items: center;
  gap: 10rpx;
  font-size: 26rpx;
  font-weight: 600;
  color: var(--hero-sub);
  letter-spacing: 1rpx;
}
.mock-tag {
  font-size: 24rpx;
  font-weight: 600;
  padding: 2rpx 14rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.24);
  color: inherit;
}
.theme-b .mock-tag {
  background: #fff;
  border: none;
}
.hero-amount {
  display: flex;
  align-items: baseline;
  margin-top: 0;
  line-height: 1.05;
  color: var(--hero-text);
  white-space: nowrap;
}
.theme-b .hero-amount {
  display: table;
  padding: 0 8rpx;
  margin-left: -8rpx;
  background: linear-gradient(180deg, transparent 62%, #ffd24d 62%, #ffd24d 94%, transparent 94%);
}
.hero-cur {
  font-size: 34rpx;
  font-weight: 700;
  margin-right: 6rpx;
  opacity: 0.95;
}
.hero-int {
  font-size: 76rpx;
  font-weight: 800;
  letter-spacing: -1rpx;
}
.hero-dec {
  font-size: 38rpx;
  font-weight: 700;
  opacity: 0.92;
}
.hero-pill {
  display: inline-flex;
  align-items: center;
  gap: 10rpx;
  margin-top: 0;
  align-self: flex-start;
  height: 52rpx;
  padding: 0 20rpx;
  border-radius: 999rpx;
  background: var(--hero-pill-bg);
  color: var(--hero-pill-text);
  font-size: 24rpx;
  font-weight: 700;
  white-space: nowrap;
}
.theme-b .hero-pill {
  border: none;
  box-shadow: none;
}
.hero-pill-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.7;
}

/* 吉祥物贴纸：金币 */
.mascot {
  position: relative;
  align-self: flex-end;
  width: 208rpx;
  height: 208rpx;
  flex-shrink: 0;
  margin-right: -4rpx;
  margin-bottom: -8rpx;
}
.mascot-coin {
  width: 100%;
  height: 100%;
  display: block;
  filter: drop-shadow(0 10rpx 14rpx rgba(0, 0, 0, 0.12));
}
.theme-b .mascot-coin {
  filter: none;
}

/* 三段统计 */
.hero-stats {
  position: relative;
  margin-top: 26rpx;
  display: flex;
  align-items: stretch;
  padding: 22rpx 4rpx;
  background: var(--hero-stat-bg);
  border-radius: var(--radius-sub, 28rpx);
  border: 3rpx solid var(--hero-stat-stroke, transparent);
  box-shadow: var(--shadow-soft, none);
}
.hs-cell {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 2rpx;
}
.hs-cell + .hs-cell::before {
  content: '';
  position: absolute;
  left: 0;
  top: 12rpx;
  bottom: 12rpx;
  width: 1px;
  background: var(--hero-stat-divider, #edf3fb);
}
.hs-ico {
  width: 58rpx;
  height: 58rpx;
  border-radius: var(--icon-radius, 50%);
  border: var(--icon-border-w, 0rpx) solid var(--icon-border, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  line-height: 1;
  margin-bottom: 10rpx;
}
.ico-income { background: #e2f8ea; }
.ico-expense { background: #fff0d9; }
.ico-balance { background: #e2efff; }
.theme-b .ico-income { background: #d7f0c2; }
.theme-b .ico-expense { background: #ffd6cc; }
.theme-b .ico-balance { background: #bfe3ff; }
.hs-label {
  font-size: 24rpx;
  color: var(--hero-stat-sub);
  line-height: 1.3;
}
.hs-val {
  margin-top: 4rpx;
  font-size: 25rpx;
  font-weight: 800;
  color: var(--hero-stat-text);
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ---------- 账户余额明细 ---------- */
.acc-card {
  margin-top: 24rpx;
  padding: 26rpx 28rpx 28rpx;
}
.acc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18rpx;
}
.acc-title {
  font-size: 28rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.acc-head-right {
  display: flex;
  align-items: center;
  gap: 14rpx;
}
.acc-hint {
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
}
.acc-manage {
  font-size: 24rpx;
  font-weight: 700;
  color: var(--brand-text, $brand);
  padding: 4rpx 0 4rpx 8rpx;
}
.acc-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.acc-item {
  width: calc((100% - 16rpx) / 2);
  display: flex;
  align-items: center;
  gap: 14rpx;
  padding: 18rpx;
  border-radius: var(--radius-chip, 20rpx);
  background: var(--card-soft, $line-soft);
  min-width: 0;
}
.acc-ico {
  width: 54rpx;
  height: 54rpx;
  border-radius: var(--icon-radius, 50%);
  border: var(--icon-border-w, 0rpx) solid var(--icon-border, transparent);
  background: var(--brand-soft, $line);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  line-height: 1;
  flex-shrink: 0;
}
.acc-info {
  min-width: 0;
  flex: 1;
}
.acc-name {
  font-size: 24rpx;
  color: var(--text-sub, $text-sub);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.acc-val {
  margin-top: 2rpx;
  font-size: 26rpx;
  font-weight: 700;
  color: var(--text-main, $text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ---------- 快捷分类 ---------- */
.quick-card {
  margin-top: 24rpx;
  padding: 28rpx 12rpx 24rpx;
}
.quick-chart {
  /* 与上方 6 列图标的外沿对齐：每列宽 1/6，图标宽 84rpx，内缩 = 列宽/2 - 42rpx */
  margin: 24rpx calc(8.333% - 42rpx) 0;
  padding-top: 22rpx;
  border-top: 1rpx solid var(--line-soft, $line-soft);
}
.theme-b .quick-chart {
  border-top: 2rpx dashed #e4d5b7;
}
.quick-grid {
  display: flex;
  flex-wrap: wrap;
  row-gap: 22rpx;
}
.quick-item {
  width: calc(100% / 6);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 2rpx;
  min-width: 0;
}
.quick-ico {
  width: 84rpx;
  height: 84rpx;
  border-radius: var(--icon-radius, 50%);
  border: var(--icon-border-w, 0rpx) solid var(--icon-border, transparent);
  box-shadow: var(--icon-shadow, none);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
  line-height: 1;
}
.quick-name {
  margin-top: 12rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--text-main, $text-main);
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
}
.quick-amt {
  margin-top: 4rpx;
  font-size: 24rpx;
  font-weight: 600;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
}

/* ---------- 区块通用 ---------- */
.recent-card,
.sec-card {
  margin-top: 24rpx;
}
.recent-card {
  padding: 28rpx 28rpx 20rpx;
}
.sec-card {
  padding: 28rpx;
}
.sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10rpx;
}
.sec-card .sec-head {
  margin-bottom: 18rpx;
}
.sec-title {
  font-size: 32rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
  letter-spacing: 0.5rpx;
}
.sec-more {
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
  padding: 6rpx 0 6rpx 16rpx;
}
.sec-tag {
  font-size: 24rpx;
  font-weight: 600;
  color: var(--text-sub, $text-sub);
  background: var(--card-soft, $line-soft);
  border-radius: 999rpx;
  padding: 4rpx 18rpx;
}

/* ---------- 最近记录 ---------- */
.recent-item {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 20rpx 0;
  border-bottom: 1rpx solid var(--line, $line);
}
.theme-b .recent-item {
  border-bottom: 2rpx dashed #e4d5b7;
}
.recent-item:last-child {
  border-bottom: none;
  padding-bottom: 8rpx;
}
.recent-ico {
  width: 76rpx;
  height: 76rpx;
  border-radius: var(--icon-radius, 50%);
  border: var(--icon-border-w, 0rpx) solid var(--icon-border, transparent);
  box-shadow: var(--icon-shadow, none);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  line-height: 1;
  flex-shrink: 0;
}
.recent-info {
  flex: 1;
  min-width: 0;
}
.recent-name {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--text-main, $text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.recent-sub {
  margin-top: 4rpx;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.recent-amt {
  flex-shrink: 0;
  font-size: 30rpx;
  font-weight: 800;
}
.recent-amt.is-expense { color: var(--expense-amt, $text-main); }
.recent-amt.is-income { color: var(--income-amt, $income); }
.theme-b .recent-amt {
  font-weight: 900;
}
.recent-empty {
  padding: 34rpx 0 26rpx;
  text-align: center;
  font-size: 25rpx;
  color: var(--text-muted, $text-muted);
}
.theme-b .more-pill {
  border-color: transparent;
  box-shadow: none;
}
.more-pill {
  width: fit-content;
  margin: 16rpx auto 6rpx;
  padding: 10rpx 34rpx;
  border-radius: 999rpx;
  background: #ffffff;
  border: 3rpx solid #2b2b2b;
  box-shadow: 3rpx 3rpx 0 rgba(43, 43, 43, 0.2);
  font-size: 24rpx;
  font-weight: 700;
  color: #2b2b2b;
  text-align: center;
}

/* ---------- 近 7 天支出 ---------- */
.bars {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 250rpx;
  padding-top: 4rpx;
}
.bar-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  min-width: 0;
}
.bar-track {
  flex: 1;
  width: 42rpx;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 4rpx;
  border-radius: 16rpx;
  background: var(--line-soft, $line-soft);
  box-sizing: border-box;
}
.bar-fill {
  width: 100%;
  background: var(--brand, $brand);
  border-radius: 999rpx;
  min-height: 6rpx;
}
.theme-b .bar-track {
  border: none;
  background: #ffffff;
}
.theme-b .bar-fill {
  border: none;
}
.bar-val {
  font-size: 24rpx;
  color: var(--text-sub, $text-sub);
  font-weight: 600;
  height: 30rpx;
  line-height: 30rpx;
}
.bar-date {
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
  margin-top: 6rpx;
}

/* ---------- 底部：A 提示条 ---------- */
.foot-hint {
  margin-top: 24rpx;
  padding: 24rpx 28rpx;
  border-radius: var(--radius-sub, 28rpx);
  background: var(--footer-bg);
  color: var(--footer-text);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14rpx;
}
.fh-left {
  display: flex;
  align-items: center;
  gap: 16rpx;
  min-width: 0;
}
.fh-emoji {
  font-size: 44rpx;
  line-height: 1;
}
.fh-title {
  font-size: 27rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.fh-sub {
  margin-top: 4rpx;
  font-size: 24rpx;
  color: var(--footer-text);
}
.fh-arrow {
  font-size: 34rpx;
  font-weight: 700;
  color: var(--brand, $brand);
  flex-shrink: 0;
}

</style>