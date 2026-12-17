<template>
  <view class="page-wrap" :class="'theme-' + theme">
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-row" :style="navTitleStyle">
        <view class="back-btn" @tap="goBack">‹</view>
        <view class="nav-title">{{ pageTitle }}</view>
      </view>
    </view>

    <view class="body">
      <view class="sum-hero is-expense">
        <view class="sh-glow"></view>
        <view class="sh-main">
          <view class="sc-label">本月支出 · {{ categoryName }}</view>
          <view class="sc-num amount">¥{{ fmtMoney(totalAmount) }}</view>
          <view class="sh-sub">共 {{ itemCount }} 笔 · 占本月支出 {{ percentText }}%</view>
        </view>
        <image class="sh-mascot" src="/static/mascot-dog.png" mode="aspectFit" />
      </view>

      <view class="list-head">
        <view class="list-title">明细列表</view>
        <view class="list-month">{{ monthLabel }}</view>
      </view>

      <view v-if="groups.length" class="list-wrap">
        <view v-for="g in groups" :key="g.date" class="day-group">
          <view class="day-head">
            <text class="day-date">{{ g.dateLabel }}</text>
            <text class="day-total">-¥{{ fmtMoney(g.total) }}</text>
          </view>
          <view class="day-list">
            <view v-for="e in g.items" :key="e._id" class="card rec-card">
              <view class="ri-dot" :style="{ background: categoryTone }">{{ categoryIcon }}</view>
              <view class="ri-main">
                <view class="ri-note">{{ e.note || categoryName }}</view>
                <view class="ri-sub">{{ categoryName }} · {{ accName(e.accountType) }}</view>
              </view>
              <view class="ri-amount">-¥{{ fmtMoney(e.amount) }}</view>
            </view>
          </view>
        </view>
      </view>
      <view v-else class="empty">该月暂无{{ categoryName }}支出</view>
    </view>
  </view>
</template>

<script>
// #ifdef H5
import { store, loadAll } from '@/h5/store.h5.js'
// #endif
// #ifdef MP
import { store, loadAll } from '@/mp/store.mp.js'
// #endif
import { metaMaps } from '@/shared/config.js'
import { getNav } from '@/shared/nav.js'
import { themeState, catIcon, catToneByKey, fmtMoney } from '@/shared/theme.js'

export default {
  data() {
    return {
      store,
      statusBarStyle: '',
      navTitleStyle: '',
      ym: '',
      categoryKey: 'other'
    }
  },
  computed: {
    maps() { return metaMaps(this.store.meta) },
    theme() { return themeState.current },
    categoryName() {
      const c = this.maps.categoryMap[this.categoryKey]
      return c ? c.name : '其他'
    },
    pageTitle() {
      return this.categoryName + '明细'
    },
    monthLabel() {
      const [y, m] = (this.ym || '').split('-')
      return y ? y + '年' + Number(m) + '月' : ''
    },
    monthExpenses() {
      const ym = this.ym
      return (this.store.expenses || []).filter((e) => String(e.expenseDate || '').slice(0, 7) === ym)
    },
    monthExpenseTotal() {
      return this.monthExpenses.reduce((n, e) => n + Number(e.amount || 0), 0)
    },
    categoryExpenses() {
      const key = this.categoryKey
      return this.monthExpenses.filter((e) => (e.category || 'other') === key)
    },
    itemCount() {
      return this.categoryExpenses.length
    },
    totalAmount() {
      return this.categoryExpenses.reduce((n, e) => n + Number(e.amount || 0), 0)
    },
    percentText() {
      const total = this.monthExpenseTotal
      if (total <= 0) return '0.0'
      return ((this.totalAmount / total) * 100).toFixed(1)
    },
    categoryTone() {
      return this.toneFromCat(this.categoryKey)
    },
    categoryIcon() {
      return catIcon(this.categoryName, this.categoryKey)
    },
    groups() {
      const map = {}
      this.categoryExpenses.forEach((e) => {
        const d = String(e.expenseDate || '')
        if (!map[d]) map[d] = { date: d, dateLabel: this.dateLabel(d), total: 0, items: [] }
        map[d].total += Number(e.amount || 0)
        map[d].items.push(e)
      })
      return Object.keys(map)
        .sort((a, b) => (a < b ? 1 : -1))
        .map((d) => {
          const g = map[d]
          g.items.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
          return g
        })
    }
  },
  onLoad(options) {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navTitleStyle = 'height:' + nav.navBar + 'px'
    this.ym = (options && options.ym) || ''
    this.categoryKey = (options && options.category) || 'other'
    if (!this.store.ready) {
      try { loadAll() } catch (e) {}
    }
  },
  methods: {
    fmtMoney,
    dateLabel(d) {
      const parts = String(d || '').split('-')
      if (parts.length < 3) return d || ''
      return Number(parts[1]) + '月' + String(parts[2]).padStart(2, '0') + '日'
    },
    accName(k) {
      const m = this.maps.accountMap
      return (m && m[k]) || k || '账户'
    },
    catColor(k) {
      const m = this.maps.categoryMap
      return m[k] ? m[k].color : '#94a3b8'
    },
    toneFromCat(k) {
      const hex = String(this.catColor(k) || '')
      const m = /^#([0-9a-fA-F]{6})$/.exec(hex)
      if (!m) return catToneByKey(k, this.theme)
      const n = parseInt(m[1], 16)
      const r = (n >> 16) & 255
      const g = (n >> 8) & 255
      const b = n & 255
      return `rgba(${r}, ${g}, ${b}, 0.16)`
    },
    goBack() {
      uni.navigateBack({
        delta: 1,
        fail() {
          uni.switchTab({ url: '/pages/records/index' })
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.page-wrap {
  padding-top: 24rpx;
  padding-bottom: calc(60rpx + env(safe-area-inset-bottom));
}
.top {
  padding: 0 $sp-6;
}
.nav-row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.back-btn {
  position: absolute;
  left: -16rpx;
  top: 50%;
  transform: translateY(-50%);
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: $fs-card-amount;
  line-height: 1;
  color: var(--text-main, $text-main);
}
.nav-title {
  color: var(--text-main, $text-main);
  font-size: $fs-nav;
  font-weight: 800;
}
.body {
  padding-bottom: 20rpx;
}
.sum-hero {
  margin: 24rpx $sp-6 0;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  min-height: 248rpx;
  padding: 28rpx 32rpx 28rpx 40rpx;
  border-radius: var(--radius-card, $radius-card);
  background: var(--hero-bg, linear-gradient(135deg, #7dbeff 0%, #4f9cf9 55%, #3b82f6 100%));
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, none);
}
.sh-glow {
  position: absolute;
  right: -80rpx;
  top: -120rpx;
  width: 300rpx;
  height: 300rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  pointer-events: none;
}
.theme-b .sh-glow { background: rgba(255, 200, 61, 0.25); }
.sh-main {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: calc(100% - 220rpx);
}
.sc-label {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  height: 40rpx;
  padding: 0 16rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.28);
  box-sizing: border-box;
  font-size: 24rpx;
  font-weight: 800;
  line-height: 1;
  color: var(--hero-sub, rgba(255, 255, 255, 0.86));
  white-space: nowrap;
}
.sum-hero.is-expense .sc-label { color: #ef4444; }
.theme-a .sum-hero .sc-label { color: #ffffff; }
.theme-b .sc-label { background: rgba(255, 244, 214, 0.85); }
.sc-num {
  margin-top: 24rpx;
  font-size: 56rpx;
  font-weight: 900;
  line-height: 1.05;
  letter-spacing: -1.5rpx;
  color: #111827;
  white-space: nowrap;
}
.theme-a .sc-num { color: #ffffff; }
.sh-sub {
  margin-top: 14rpx;
  font-size: 22rpx;
  font-weight: 700;
  line-height: 1.3;
  color: var(--hero-sub, rgba(255, 255, 255, 0.86));
  white-space: nowrap;
}
.sh-mascot {
  position: absolute;
  right: 16rpx;
  bottom: 10rpx;
  width: 216rpx;
  height: 216rpx;
  z-index: 1;
  filter: drop-shadow(0 8rpx 12rpx rgba(0, 0, 0, 0.14));
}
.theme-b .sh-mascot { filter: none; }

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 32rpx $sp-6 18rpx;
}
.list-title {
  font-size: $fs-title;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.list-month {
  font-size: 22rpx;
  font-weight: 700;
  color: var(--text-sub, $text-sub);
}
.list-wrap { padding: 0 $sp-6; }
.day-group {
  margin-bottom: $sp-5;
  padding-left: 26rpx;
  position: relative;
}
.day-group::before {
  content: '';
  position: absolute;
  left: 4rpx;
  top: 12rpx;
  bottom: 6rpx;
  width: 4rpx;
  border-radius: 4rpx;
  background: var(--line, $line);
}
.day-group:last-child::before { bottom: 0; }
.day-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4rpx 0 12rpx;
}
.day-date {
  font-size: 26rpx;
  font-weight: 700;
  color: var(--text-sub, $text-sub);
}
.day-total {
  font-size: 26rpx;
  font-weight: 800;
  color: #ef4444;
}
.day-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}
.rec-card {
  display: flex;
  align-items: center;
  padding: $sp-5;
}
.ri-dot {
  width: 72rpx;
  height: 72rpx;
  border-radius: var(--icon-radius, 50%);
  border: var(--icon-border-w, 0rpx) solid var(--icon-border, transparent);
  box-shadow: var(--icon-shadow, none);
  background: var(--brand-soft, $brand);
  color: var(--text-main, $text-main);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  margin-right: 20rpx;
  flex-shrink: 0;
}
.ri-main { flex: 1; min-width: 0; }
.ri-note {
  font-size: $fs-body;
  color: var(--text-main, $text-main);
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ri-sub {
  font-size: $fs-sub;
  color: var(--text-sub, $text-sub);
  margin-top: 6rpx;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ri-amount {
  font-size: $fs-action;
  font-weight: 700;
  color: #ef4444;
  flex-shrink: 0;
  margin-left: 16rpx;
}
.theme-b .ri-amount { font-weight: 900; }
.empty {
  text-align: center;
  color: var(--text-muted, $text-muted);
  font-size: $fs-sub;
  padding: 80rpx 0;
}
</style>