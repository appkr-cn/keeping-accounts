<template>
  <view class="page-wrap">
    <!-- 顶部 -->
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-title" :style="navTitleStyle">记录</view>
      <scroll-view scroll-x class="tab-scroll" :show-scrollbar="false">
        <view class="tab-row">
          <view
            v-for="t in tabs"
            :key="t.key"
            class="tab-item"
            :class="{ on: active === t.key }"
            @tap="active = t.key"
          >{{ t.name }}</view>
        </view>
      </scroll-view>
    </view>

    <view class="body">
      <!-- ===== 支出 ===== -->
      <block v-if="active === 'expense'">
        <view v-for="g in expenseGroups" :key="g.date" class="day-group">
          <view class="day-head">
            <view class="day-date">{{ g.date }}</view>
            <view class="day-top-cat" v-if="g.topCat">{{ g.topCat.name }} ¥{{ fmt(g.topCat.amount) }}（{{ g.topCat.pct }}%）</view>
            <view class="day-sum">
              <text class="ds-exp amount">支出 ¥{{ fmt(g.expenseTotal) }}</text>
            </view>
          </view>
          <view
            v-for="e in g.items"
            :key="e._id"
            class="card rec-card"
            @longpress="onItemLongPress(e, 'expense')"
            @tap="onEditItem(e, 'expense')"
          >
            <view class="ri-dot" :style="{ background: catColor(e.category) }">{{ catName(e.category).slice(0,1) }}</view>
            <view class="ri-main">
              <view class="ri-note">{{ e.note || catName(e.category) }}</view>
              <view class="ri-sub">{{ catName(e.category) }} · {{ accName(e.accountType) }}</view>
            </view>
            <view class="ri-amount amount expense">-¥{{ fmt(e.amount) }}</view>
          </view>
        </view>
        <view v-if="!expenseGroups.length" class="empty">暂无支出记录</view>
      </block>

      <!-- ===== 收入 ===== -->
      <block v-if="active === 'income'">
        <view v-for="g in incomeGroups" :key="g.date" class="day-group">
          <view class="day-head">
            <view class="day-date">{{ g.date }}</view>
            <view class="day-sum">
              <text class="ds-inc amount">收入 ¥{{ fmt(g.incomeTotal) }}</text>
            </view>
          </view>
          <view
            v-for="e in g.items"
            :key="e._id"
            class="card rec-card"
            @tap="onEditItem(e, 'income')"
            @longpress="onItemLongPress(e, 'income')"
          >
            <view class="ri-dot income-dot">{{ sourceName(e.source).slice(0,1) }}</view>
            <view class="ri-main">
              <view class="ri-note">{{ e.note || sourceName(e.source) }}</view>
              <view class="ri-sub">{{ sourceName(e.source) }} · {{ accName(e.accountType) }}</view>
            </view>
            <view class="ri-amount amount income">+¥{{ fmt(e.amount) }}</view>
          </view>
        </view>
        <view v-if="!incomeGroups.length" class="empty">暂无收入记录</view>
      </block>

      <!-- ===== 余额 ===== -->
      <block v-if="active === 'balance'">
        <view class="bal-list">
          <view class="card bank-card bal-card" v-for="b in store.balances" :key="b.accountType">
            <view class="bc-top">
              <view class="bc-name">{{ accName(b.accountType) }}</view>
              <view class="bc-mark">¥</view>
            </view>
            <view class="bc-body">
              <view class="bc-amount amount" :class="{ credit: isCredit(b.accountType) }">¥{{ fmt(b.currentBalance) }}</view>
              <view class="bc-foot">
                <text class="bc-init">账户余额</text>
              </view>
            </view>
          </view>
        </view>
        <view class="card total-card">
          <text>剩余金额总计</text>
          <text class="amount total-val">¥{{ store.totalBalance }}</text>
        </view>
      </block>

      <!-- ===== 信用卡 ===== -->
      <block v-if="active === 'credit'">
        <view class="credit-list">
          <view class="card bank-card credit-card">
            <view class="bc-top">
              <view class="bc-name">交通信用卡</view>
              <view class="bc-mark">信用卡</view>
            </view>
            <view class="bc-body">
              <view class="bc-amount amount">¥{{ creditSummary.bocom }}</view>
              <view class="bc-foot">
                <text class="bc-init">待还</text>
              </view>
            </view>
          </view>
          <view class="card bank-card credit-card">
            <view class="bc-top">
              <view class="bc-name">广发信用卡</view>
              <view class="bc-mark">信用卡</view>
            </view>
            <view class="bc-body">
              <view class="bc-amount amount">¥{{ creditSummary.cgb }}</view>
              <view class="bc-foot">
                <text class="bc-init">待还</text>
              </view>
            </view>
          </view>
        </view>
        <view class="repay-list" v-if="store.creditPayments.length">
          <view
            v-for="p in store.creditPayments"
            :key="p._id"
            class="card rec-card"
            @longpress="onDeletePayment(p)"
          >
            <view class="ri-dot repay-dot">还</view>
            <view class="ri-main">
              <view class="ri-note">{{ p.note || '信用卡还款' }}</view>
              <view class="ri-sub">{{ cardName(p.cardType) }} · {{ accName(p.sourceAccount) }} · {{ p.payDate }}</view>
            </view>
            <view class="ri-amount amount expense">-¥{{ fmt(p.amount) }}</view>
          </view>
        </view>
        <view v-else class="empty">暂无还款记录</view>
      </block>

      <!-- ===== 愿望 ===== -->
      <block v-if="active === 'wish'">
        <view
          v-for="w in currentTargets"
          :key="w._id"
          class="card bank-card target-card"
          @longpress="onDeleteTarget(w)"
        >
          <view class="bc-top">
            <view class="bc-name">{{ w.name }}</view>
            <view class="bc-mark">愿</view>
          </view>
          <view class="bc-body">
            <view class="bc-amount amount">¥{{ fmt(w.savedAmount) }}</view>
            <view class="bc-foot">
              <text class="bc-init">目标 ¥{{ fmt(w.targetAmount) }}</text>
              <view v-if="pct(w) >= 100" class="buy-btn" @tap.stop="onBuy(w)">去购买</view>
            </view>
            <view class="tg-source" v-if="w.sourceAccount">来源：{{ accName(w.sourceAccount) }}</view>
          </view>
        </view>
        <view v-if="!currentTargets.length" class="empty">暂无愿望</view>
      </block>
    </view>

    <record-dialog
      :show="recordShow"
      :edit-item="editItem"
      :wish-list="store.wishes"
      :tabs="dialogTabs"
      :default-type="dialogDefault"
      @close="onDialogClose"
      @saved="onSaved"
    />
  </view>
</template>

<script>
// #ifdef H5
import { store, loadAll } from '@/h5/store.h5.js'
// #endif
// #ifdef MP-WEIXIN
import { store, loadAll } from '@/mp/store.mp.js'
// #endif
import { metaMaps } from '@/shared/config.js'
// #ifdef H5
import { expenseApi, incomeApi, creditApi, wishApi } from '@/h5/api/index.h5.js'
// #endif
// #ifdef MP-WEIXIN
import {
  expenseApi, incomeApi, creditApi, wishApi
} from '@/mp/api/index.mp.js'
// #endif
import RecordDialog from '@/components/record-dialog.vue'
import { getNav } from '@/shared/nav.js'

export default {
  components: { RecordDialog },
  data() {
    return {
      store,
      statusBarStyle: '',
      navTitleStyle: '',
      active: 'expense',
      tabs: [
        { key: 'expense', name: '支出' },
        { key: 'income', name: '收入' },
        { key: 'balance', name: '余额' },
        { key: 'credit', name: '卡债' },
        { key: 'wish', name: '愿望' }
      ],
      recordShow: false,
      editItem: null,
      dialogTabs: ['expense'],
      dialogDefault: 'expense'
    }
  },
  computed: {
    maps() { return metaMaps(this.store.meta) },
    expenseGroups() {
      return this.groupBy(this.store.expenses, 'expenseDate', 'createdAt', 'expense')
    },
    incomeGroups() {
      return this.groupBy(this.store.incomes, 'incomeDate', 'createdAt', 'income')
    },
    currentTargets() {
      return this.store.wishes
    },
    creditSummary() {
      const find = (k) => {
        const b = this.store.balances.find((x) => x.accountType === k)
        return b ? Math.abs(Number(b.currentBalance)) : 0
      }
      return {
        bocom: find('bocom_credit').toFixed(2),
        cgb: find('cgb_credit').toFixed(2)
      }
    }
  },
  onLoad() {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navTitleStyle = 'height:' + nav.navBar + 'px'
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
    catName(k) { const m = this.maps.categoryMap; return m[k] ? m[k].name : '其他' },
    catColor(k) { const m = this.maps.categoryMap; return m[k] ? m[k].color : '#94a3b8' },
    accName(k) { const m = this.maps.accountMap; return m[k] || k },
    sourceName(k) { const m = this.maps.sourceMap; return m[k] || '其他' },
    cardName(k) { const m = this.maps.cardMap; return m[k] || k },
    isCredit: (k) => k.indexOf('credit') >= 0,
    groupBy(list, dateField, timeField, kind) {
      const map = {}
      ;(list || []).forEach((e) => {
        const d = e[dateField] || ''
        if (!map[d]) map[d] = { date: d, items: [], expenseTotal: 0, incomeTotal: 0, catMap: {} }
        map[d].items.push(e)
        const amt = Number(e.amount || 0)
        if (kind === 'expense') {
          map[d].expenseTotal += amt
          if (e.category) map[d].catMap[e.category] = (map[d].catMap[e.category] || 0) + amt
        } else {
          map[d].incomeTotal += amt
        }
      })
      const groups = Object.keys(map).sort((a, b) => (a < b ? 1 : -1)).map((d) => {
        const g = map[d]
        // 组内按录入时间倒序
        g.items.sort((a, b) => String(a[timeField] || '') < String(b[timeField] || '') ? 1 : -1)
        // 最大支出类型
        let topCat = null
        const keys = Object.keys(g.catMap)
        if (keys.length) {
          const tk = keys.reduce((a, b) => (g.catMap[a] > g.catMap[b] ? a : b))
          const conf = this.maps.categoryMap[tk]
          topCat = {
            name: conf ? conf.name : tk,
            amount: g.catMap[tk],
            pct: g.expenseTotal ? Math.round((g.catMap[tk] / g.expenseTotal) * 100) : 0
          }
        }
        g.topCat = topCat
        return g
      })
      return groups
    },
    pct(w) {
      const t = Number(w.targetAmount || 0)
      if (t <= 0) return 0
      return Math.min(100, Math.round((Number(w.savedAmount || 0) / t) * 100))
    },
    onEditItem(e, kind) {
      this.editItem = { ...e, _kind: kind }
      this.dialogTabs = [kind]
      this.dialogDefault = kind
      this.recordShow = true
    },
    onItemLongPress(e, kind) {
      uni.showActionSheet({
        itemList: ['编辑', '删除'],
        success: (r) => {
          if (r.tapIndex === 0) this.onEditItem(e, kind)
          else this.onDelete(e, kind)
        }
      })
    },
    async onDelete(e, kind) {
      const api = kind === 'expense' ? expenseApi : incomeApi
      try {
        await uni.showModal({ title: '确认删除该记录？', success: async (r) => {
          if (r.confirm) {
            await api.remove(e._id)
            uni.showToast({ title: '已删除' })
            loadAll(true)
          }
        }})
      } catch (err) {}
    },
    async onDeletePayment(p) {
      const r = await new Promise((res) => uni.showModal({ title: '删除该还款记录？', success: (x) => res(x.confirm) }))
      if (r) { await creditApi.remove(p._id); loadAll(true) }
    },
    async onDeleteTarget(w) {
      const r = await new Promise((res) => uni.showModal({ title: '删除该愿望？', success: (x) => res(x.confirm) }))
      if (r) { await wishApi.remove(w._id); loadAll(true) }
    },
    onBuy(w) {
      uni.showModal({
        title: '🎉 恭喜获得一件神兵',
        content: `「${w.name}」已达成，去把它拿下吧！`,
        showCancel: false
      })
    },
    onDialogClose() {
      this.recordShow = false
      this.editItem = null
    },
    onSaved() {
      this.recordShow = false
      this.editItem = null
      loadAll(true)
    }
  }
}
</script>

<style lang="scss" scoped>
.top {
  background: $card;
  margin: $sp-5 $sp-6 0;
  padding: $sp-6 $sp-6 $sp-4;
  border-radius: $radius-card;
}
.nav-title {
  color: $text-main;
  font-size: $fs-nav;
  font-weight: 700;
  display: flex;
  align-items: center;
  padding: 0 0 $sp-4;
}
.tab-scroll {
  white-space: nowrap;
}
.tab-row {
  display: flex;
  gap: 14rpx;
  padding-bottom: $sp-1;
}
.tab-item {
  flex: 1;
  text-align: center;
  padding: 14rpx 0;
  font-size: $fs-sub;
  color: $text-sub;
  background: $line;
  border-radius: $radius-pill;
  &.on {
    background: $brand;
    color: #fff;
    font-weight: 700;
  }
}
.body { padding: $sp-5 $sp-6; }
.day-group { margin-bottom: $sp-4; }
.day-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding: $sp-1 $sp-1 $sp-3;
}
.day-date { font-size: $fs-body; font-weight: 700; color: $text-main; }
.day-sum { display: flex; gap: $sp-4; font-size: $fs-sub; }
.ds-exp { color: $expense; }
.ds-inc { color: $brand; }
.day-top-cat {
  flex: 1;
  text-align: left;
  font-size: $fs-sub;
  color: $text-sub;
  padding: 0 $sp-1;
}
.rec-card {
  display: flex;
  align-items: center;
  padding: $sp-5;
  margin-bottom: $sp-4;
}
.rec-card:last-child { margin-bottom: 0; }
.repay-list {
  display: flex;
  flex-direction: column;
}
.ri-dot {
  width: 68rpx;
  height: 68rpx;
  border-radius: 18rpx;
  background: $brand;
  color: #fff;
  text-align: center;
  line-height: 68rpx;
  font-size: $fs-body;
  font-weight: 600;
  margin-right: $sp-4;
  flex-shrink: 0;
}
.income-dot { background: $brand; }
.repay-dot { background: $text-sub; }
.ri-main { flex: 1; min-width: 0; }
.ri-note {
  font-size: $fs-body;
  color: $text-main;
  font-weight: 500;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ri-sub { font-size: $fs-sub; color: $text-sub; margin-top: 6rpx; }
.ri-amount { font-size: $fs-action; font-weight: 700; flex-shrink: 0; }
.ri-amount.expense { color: $expense; }
.ri-amount.income { color: $brand; }
.empty { text-align: center; color: $text-muted; font-size: $fs-sub; padding: 80rpx 0; }
.bal-list {
  display: flex;
  flex-direction: column;
  gap: $sp-4;
}
.bank-card {
  padding: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.bc-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: $brand;
  padding: $sp-5 $sp-6;
}
.bc-name { font-size: $fs-body; font-weight: 600; color: #fff; }
.bc-mark { font-size: $fs-title; font-weight: 700; color: rgba(255, 255, 255, 0.85); }
.bc-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: $sp-6;
  min-height: 150rpx;
}
.bc-amount {
  font-size: $fs-card-amount;
  font-weight: 800;
  color: $text-main;
}
.bc-amount.credit { color: $text-main; }
.bc-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: $sp-4;
}
.bc-init { font-size: $fs-sub; color: $text-sub; }
.total-card {
  margin-top: $sp-4;
  padding: 30rpx;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: $fs-body;
  color: $text-sub;
}
.total-val { font-size: $fs-stat; font-weight: 800; color: $brand; }
.credit-list {
  display: flex;
  flex-direction: column;
  gap: $sp-4;
}
.target-card { /* 间距由 bank-card 与列表 gap 控制 */ }
.tg-source {
  margin-top: $sp-3;
  font-size: $fs-sub;
  color: $text-sub;
}
.buy-btn {
  background: $expense;
  color: #fff;
  font-size: $fs-sub;
  padding: 10rpx $sp-6;
  border-radius: $radius-pill;
}
</style>
