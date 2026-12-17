<template>
  <view class="page-wrap" :class="'theme-' + theme">
    <GlobalSkeleton v-if="!store.ready" variant="category" :show-tabbar="false" :status-bar-style="statusBarStyle" />
    <block v-else>
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-row" :style="navTitleStyle">
        <view class="back-btn" @tap="goBack">‹</view>
        <view class="nav-title">{{ pageTitle }}</view>
      </view>
    </view>

    <view class="body">
      <GlobalSummaryCard tone="expense">
        <template #label>本月支出 · {{ categoryName }}</template>
        <template #default>¥{{ fmtMoney(totalAmount) }}</template>
        <template #sub>共 {{ itemCount }} 笔 · 占本月支出 {{ percentText }}%</template>
      </GlobalSummaryCard>

      <view class="list-head">
        <view class="list-title">明细列表</view>
        <view class="list-month">{{ monthLabel }}</view>
      </view>

      <view class="list-wrap">
        <GlobalRecordList
          variant="plain"
          :groups="listGroups"
          :empty-text="'该月暂无' + categoryName + '支出'"
        />
      </view>
    </view>
    </block>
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
import GlobalSummaryCard from '@/components/global/GlobalSummaryCard.vue'
import GlobalRecordList from '@/components/global/GlobalRecordList.vue'
import GlobalSkeleton from '@/components/global/GlobalSkeleton.vue'

export default {
  components: { GlobalSummaryCard, GlobalRecordList, GlobalSkeleton },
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
    },
    listGroups() {
      return this.groups.map((g) => ({
        key: g.date,
        date: g.dateLabel,
        totalText: this.fmtMoney(g.total),
        items: g.items.map((e) => ({
          _id: e._id,
          icon: this.categoryIcon,
          tone: this.categoryTone,
          note: e.note || this.categoryName,
          sub: this.categoryName + ' · ' + this.accName(e.accountType),
          amountText: '-¥' + this.fmtMoney(e.amount)
        }))
      }))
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
</style>