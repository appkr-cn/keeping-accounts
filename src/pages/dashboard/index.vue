<template>
  <view class="page-wrap">
    <!-- 顶部 -->
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-row" :style="navStyle">
        <view class="brand">
          <view class="logo">¥</view>
          <view class="brand-txt">
            <view class="brand-name">来上亿笔</view>
          </view>
        </view>
        <view class="nav-action">
          <view class="top-btn" @tap="openRecord">记一笔</view>
        </view>
      </view>
    </view>

    <view class="body">
      <!-- 总余额卡 -->
      <view class="card balance-card">
        <view class="bc-label">
          账户总余额
          <text v-if="store.isMock" class="mock-tag">测试数据</text>
        </view>
        <view class="bc-amount amount"><text class="ba-currency">¥</text>{{ store.totalBalance }}</view>
        <view class="bc-accounts">
          <view class="bc-acc" v-for="b in store.balances" :key="b.accountType">
            <text class="ba-name">{{ accName(b.accountType) }}</text>
            <text class="ba-val amount">¥{{ fmt(b.currentBalance) }}</text>
          </view>
        </view>
      </view>

      <!-- 本月支出 / 收入 -->
      <view class="month-row">
        <view class="card month-card expense">
          <view class="mc-label">本月支出</view>
          <view class="mc-val amount">¥{{ store.stats.monthExpense }}</view>
        </view>
        <view class="card month-card income">
          <view class="mc-label">本月收入</view>
          <view class="mc-val amount">¥{{ store.stats.monthIncome }}</view>
        </view>
      </view>

      <!-- 支出分类占比 -->
      <view class="card sec-card">
        <view class="sec-title">支出分类占比</view>
        <category-stack :data="store.stats.categoryBreakdown" :total="store.stats.monthExpense" />
      </view>

      <!-- 近 7 天 -->
      <view class="card sec-card">
        <view class="sec-title">近 7 天支出</view>
        <view class="bars">
          <view class="bar-col" v-for="(d, i) in sevenDays" :key="i">
            <view class="bar-track">
              <view class="bar-fill" :style="{ height: barH(d.expense) + '%' }"></view>
            </view>
            <view class="bar-val amount">{{ Number(d.expense) > 0 ? Number(d.expense).toFixed(0) : '' }}</view>
            <view class="bar-date">{{ d.date }}</view>
          </view>
        </view>
      </view>
    </view>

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
import { getNav } from '@/shared/nav.js'
import CategoryStack from '@/components/category-stack.vue'
import RecordDialog from '@/components/record-dialog.vue'

export default {
  components: { CategoryStack, RecordDialog },
  data() {
    return {
      store,
      statusBarStyle: '',
      navStyle: '',
      recordShow: false
    }
  },
  computed: {
    maps() { return metaMaps(this.store.meta) },
    sevenDays() {
      return this.store.stats.sevenDays || []
    },
    maxExp() {
      let m = 0
      this.sevenDays.forEach((d) => { m = Math.max(m, Number(d.expense || 0)) })
      return m || 1
    }
  },
  onLoad() {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navStyle = 'height:' + nav.navBar + 'px;padding-right:' + nav.menuRight + 'px'
    loadAll()
  },
  onShow() {
    if (this.store.ready) loadAll()
  },
  onPullDownRefresh() {
    loadAll(true).then(() => uni.stopPullDownRefresh())
  },
  methods: {
    fmt: (v) => Number(v || 0).toFixed(2),
    accName(k) { const m = this.maps.accountMap; return m[k] || k },
    barH(v) {
      const n = Number(v || 0)
      return Math.max(n > 0 ? 8 : 0, Math.round((n / this.maxExp) * 100))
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
.top {
  background: $card;
  margin: $sp-5 $sp-6 0;
  padding: $sp-6;
  border-radius: $radius-card;
}
.nav-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.nav-action {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}
.brand {
  display: flex;
  align-items: center;
  min-width: 0;
}
.logo {
  width: $btn-h;
  height: $btn-h;
  border-radius: 20rpx;
  background: rgba(16, 185, 129, 0.12);
  color: $brand;
  font-size: $fs-nav;
  font-weight: 700;
  text-align: center;
  line-height: $btn-h;
  margin-right: $sp-3;
}
.brand-name {
  color: $text-main;
  font-size: $fs-nav;
  font-weight: 700;
}
.top-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: $btn-h;
  padding: 0 $sp-5;
  background: $expense;
  color: #fff;
  font-size: $fs-sub;
  font-weight: 600;
  border-radius: $radius-pill;
}
.body {
  padding: 0 $sp-6;
  margin-top: $sp-4;
}
.balance-card {
  padding: $pad-card-lg;
  background: $card;
}
.bc-label {
  font-size: $fs-sub;
  color: $text-sub;
  display: flex;
  align-items: center;
}
.mock-tag {
  font-size: $fs-caption;
  color: $text-sub;
  background: $line;
  border-radius: $radius-pill;
  padding: 2rpx $sp-3;
  margin-left: $sp-3;
}
.bc-amount {
  display: flex;
  align-items: baseline;
  font-size: $fs-balance;
  font-weight: 800;
  color: $text-main;
  margin: $sp-2 0 $sp-4;
}
.ba-currency {
  font-size: $fs-stat;
  font-weight: 600;
  color: $text-sub;
  margin-right: $sp-1;
}
.bc-accounts {
  display: flex;
  flex-wrap: wrap;
  gap: $sp-4 $sp-5;
  border-top: 1rpx solid $line;
  padding-top: $sp-4;
}
.bc-acc {
  width: calc((100% - $sp-5) / 2);
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 6rpx 0;
}
.ba-name {
  font-size: $fs-sub;
  color: $text-muted;
}
.ba-val {
  font-size: $fs-sub;
  color: $text-main;
  font-weight: 600;
}
.month-row {
  display: flex;
  gap: $sp-4;
  margin-top: $sp-4;
}
.month-card {
  flex: 1;
  padding: $pad-card;
  background: $card;
}
.mc-label {
  font-size: $fs-sub;
  color: $text-sub;
}
.mc-val {
  font-size: $fs-stat;
  font-weight: 700;
  margin-top: 10rpx;
}
.expense .mc-val { color: $expense; }
.income .mc-val { color: $brand; }
.sec-card {
  margin-top: $sp-4;
  padding: $pad-card;
}
.sec-title {
  font-size: $fs-title;
  font-weight: 700;
  color: $text-main;
  margin-bottom: $sp-4;
}
.bars {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 240rpx;
  padding-top: $sp-4;
}
.bar-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}
.bar-track {
  flex: 1;
  width: 36rpx;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.bar-fill {
  width: 100%;
  background: $brand;
  border-radius: 12rpx 12rpx 0 0;
  min-height: 4rpx;
}
.bar-val {
  font-size: $fs-caption;
  color: $text-muted;
  margin-top: 6rpx;
}
.bar-date {
  font-size: $fs-caption;
  color: $text-muted;
  margin-top: 2rpx;
}
</style>
