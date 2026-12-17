<template>
  <view class="page-wrap" :class="'theme-' + theme">
    <!-- 顶部：居中标题 -->
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-row" :style="navTitleStyle">
        <view class="nav-title">记录</view>
      </view>
    </view>

    <!-- 月份栏：日期选择 — 视图胶囊 — 月份箭头 -->
    <view class="month-bar">
      <picker class="month-picker" mode="date" fields="month" :value="activeYm" :end="ym" @change="onMonthPick">
        <view class="month-cur">
          <text class="month-label">{{ selectedMonthLabel }}</text>
          <text class="month-caret">▾</text>
        </view>
      </picker>
      <view class="view-seg">
        <view class="vs-item" :class="{ on: viewMode === 'flow' }" @tap="viewMode = 'flow'">流水</view>
        <view class="vs-item" :class="{ on: viewMode === 'stats' }" @tap="viewMode = 'stats'">统计</view>
      </view>
      <view class="month-arrows">
        <view class="ma-btn" @tap="prevMonth">‹</view>
        <view class="ma-btn" :class="{ disabled: !canNextMonth }" @tap="nextMonth">›</view>
      </view>
    </view>

    <block v-if="viewMode === 'flow'">
    <!-- 当月汇总大卡：按当前标签展示支出 / 收入 / 愿望数据 -->
    <view class="sum-hero" :class="'is-' + active">
      <view class="sh-glow"></view>
      <view class="sh-main">
        <template v-if="active === 'wish'">
          <view class="sc-label">愿望已存</view>
          <view class="sc-num amount">¥{{ fmtMoney(wishSavedTotal) }}</view>
          <view class="sh-wish-meta">共 {{ wishCount }} 个 · 达成 {{ wishDoneCount }} 个 · 总进度 {{ wishProgress }}%</view>
        </template>
        <template v-else>
          <view class="sc-label">{{ active === 'expense' ? '本月支出' : '本月收入' }}</view>
          <view class="sc-num amount">¥{{ fmtMoney(active === 'expense' ? monthExpenseTotal : monthIncomeTotal) }}</view>
          <view class="sh-balance-line">本月结余 {{ balanceText }}</view>
        </template>
      </view>
      <image class="sh-mascot" src="/static/mascot-dog.png" mode="aspectFit" />
    </view>
    <!-- 三标签 -->
    <view class="tab-row">
      <view
        v-for="t in tabs"
        :key="t.key"
        class="tab-item"
        :class="{ on: active === t.key }"
        @tap="active = t.key"
      >{{ t.name }}</view>
    </view>
    <view class="body">
      <!-- ===== 支出 ===== -->
      <block v-if="active === 'expense'">
        <view v-for="g in expenseGroups" :key="g.date" class="day-group">
          <view class="day-head">
            <view class="day-left">
              <view class="tl-dot"></view>
              <text class="day-date">{{ g.date }}</text>
            </view>
            <view class="day-right">
              <text class="ds-exp amount">¥{{ fmt(g.expenseTotal) }}</text>
            </view>
          </view>

          <view class="day-list">
            <view
              v-for="e in g.items"
              :key="e._id"
              class="card rec-card"
              @longpress="onItemLongPress(e, 'expense')"
              @tap="onEditItem(e, 'expense')"
            >
              <view class="ri-dot" :style="{ background: toneFromCat(e.category) }">{{ catIcon(catName(e.category), e.category) }}</view>
              <view class="ri-main">
                <view class="ri-note">{{ e.note || catName(e.category) }}</view>
                <view class="ri-sub">{{ catName(e.category) }} · {{ accName(e.accountType) }}</view>
              </view>
              <view class="ri-amount amount expense">-¥{{ fmt(e.amount) }}</view>
            </view>
          </view>
        </view>
        <view v-if="!expenseGroups.length" class="empty">{{ activeYm === ym ? '暂无支出记录' : '该月暂无支出记录' }}</view>
      </block>

      <!-- ===== 收入 ===== -->
      <block v-if="active === 'income'">
        <view v-for="g in incomeGroups" :key="g.date" class="day-group">
          <view class="day-head">
            <view class="day-left">
              <view class="tl-dot inc"></view>
              <text class="day-date">{{ g.date }}</text>
            </view>
            <view class="day-right">
              <text class="ds-inc amount">¥{{ fmt(g.incomeTotal) }}</text>
            </view>
          </view>
          <view class="day-list">
            <view
              v-for="e in g.items"
              :key="e._id"
              class="card rec-card"
              @tap="onEditItem(e, 'income')"
              @longpress="onItemLongPress(e, 'income')"
            >
              <view class="ri-dot income-dot" :style="{ background: catTone(6, theme) }">{{ catIcon(sourceName(e.source), e.source) }}</view>
              <view class="ri-main">
                <view class="ri-note">{{ e.note || sourceName(e.source) }}</view>
                <view class="ri-sub">{{ sourceName(e.source) }} · {{ accName(e.accountType) }}</view>
              </view>
              <view class="ri-amount amount income">+¥{{ fmt(e.amount) }}</view>
            </view>
          </view>
        </view>
        <view v-if="!incomeGroups.length" class="empty">{{ activeYm === ym ? '暂无收入记录' : '该月暂无收入记录' }}</view>
      </block>

      <!-- ===== 愿望 ===== -->
      <block v-if="active === 'wish'">
        <view class="wc-btn" @tap="openSaveFor(currentTargets[0])">
          <text class="wc-plus">＋</text>
          <text>存一笔</text>
        </view>
        <view
          v-for="(w, idx) in currentTargets"
          :key="w._id"
          class="wish-card"
          :class="{ feat: idx === 0 }"
          @longpress="onDeleteTarget(w)"
        >
          <view class="wc-head">
            <view class="wc-ico">🎯</view>
            <view class="wc-main">
              <view class="wc-name">{{ w.name }}</view>
              <view class="wc-sub">已存 {{ w.savedCount || 0 }} 笔<text v-if="w.sourceAccount"> · {{ accName(w.sourceAccount) }}</text></view>
            </view>
            <view class="wc-actions">
              <view v-if="pct(w) >= 100" class="wc-buy" @tap.stop="onBuy(w)">去购买</view>
              <view class="wc-more" @tap.stop="onDeleteTarget(w)">···</view>
            </view>
          </view>
          <view class="wc-amts">
            <text class="wc-saved amount">¥{{ fmt(w.savedAmount) }}</text>
            <text class="wc-total">/ ¥{{ fmt(w.targetAmount) }}</text>
            <text class="wc-pct">{{ pct(w) }}%</text>
          </view>
          <view class="wc-track">
            <view class="wc-fill" :style="{ width: pct(w) + '%' }"></view>
          </view>

        </view>
        <view v-if="!currentTargets.length" class="empty">暂无愿望</view>
      </block>
    </view>
    </block>
    <block v-else>
      <!-- 统计视图：本月支出概览 -->
      <view class="sum-hero is-expense">
        <view class="sh-glow"></view>
        <view class="sh-main">
          <view class="sc-label">本月支出</view>
          <view class="sc-num amount">¥{{ fmtMoney(monthExpenseTotal) }}</view>
          <view class="sh-wish-meta">共 {{ statsCount }} 笔消费，日均 ¥{{ fmtMoney(statsDailyAvg) }}</view>
        </view>
        <image class="sh-mascot" src="/static/mascot-dog.png" mode="aspectFit" />
      </view>

      <!-- 支出构成 -->
      <view class="stats-card">
        <view class="stats-head">
          <view class="stats-title">支出构成</view>
          <view class="stat-seg">
            <view class="ss-item" :class="{ on: statMode === 'category' }" @tap="statMode = 'category'">按类别</view>
            <view class="ss-item" :class="{ on: statMode === 'amount' }" @tap="statMode = 'amount'">按金额</view>
          </view>
        </view>
        <view v-if="statsLegend.length" class="donut-wrap">
          <view class="donut">
            <canvas canvas-id="statsDonut" id="statsDonut" class="donut-canvas"></canvas>
          </view>
          <view class="legend">
            <view v-for="it in statsLegend" :key="it.key" class="legend-row">
              <view class="legend-dot" :style="{ background: it.color }"></view>
              <text class="legend-name">{{ it.name }}</text>
              <text class="legend-val">{{ statMode === 'category' ? it.percentText + '%' : '¥' + fmtMoney(it.amount) }}</text>
            </view>
          </view>
        </view>
        <view v-else class="stats-empty">本月暂无支出</view>
      </view>

      <!-- 支出类别排行 -->
      <view v-if="statsLegend.length" class="stats-card">
        <view class="stats-head">
          <view class="stats-title">支出类别排行</view>
        </view>
        <view class="rank-list">
          <view v-for="it in statsRanking" :key="it.key" class="rank-row" @tap="openCategory(it)">
            <view class="rank-ico" :style="{ background: toneFromCat(it.key) }">{{ it.icon }}</view>
            <view class="rank-main">
              <view class="rank-top">
                <text class="rank-name">{{ it.name }}</text>
                <text class="rank-amt">¥{{ fmtMoney(it.amount) }}</text>
              </view>
              <view class="rank-pct">占比 {{ it.percentText }}%</view>
              <view class="rank-track"><view class="rank-fill" :style="{ width: it.barWidth + '%', background: it.color }"></view></view>
            </view>
            <text class="rk-arrow">›</text>
          </view>
        </view>
      </view>
    </block>

    <!-- 底部导航（双端自绘，跟随双主题） -->
    <app-tabbar active="records" />

    <record-dialog
      :show="recordShow"
      :edit-item="editItem"
      :wish-list="store.wishes"
      :tabs="dialogTabs"
      :default-type="dialogDefault"
      :preset-target-id="presetTargetId"
      @close="onDialogClose"
      @saved="onSaved"
    />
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
// #ifdef H5
import { expenseApi, incomeApi, wishApi } from '@/h5/api/index.h5.js'
// #endif
// #ifdef MP
import {
  expenseApi, incomeApi, wishApi
} from '@/mp/api/index.mp.js'
// #endif
import RecordDialog from '@/components/record-dialog.vue'
import { getNav } from '@/shared/nav.js'
import { themeState, catIcon, catTone, catToneByKey, fmtMoney } from '@/shared/theme.js'
import AppTabbar from '@/components/app-tabbar.vue'

export default {
  components: { RecordDialog, AppTabbar },
  data() {
    return {
      store,
      statusBarStyle: '',
      navTitleStyle: '',
      active: 'expense',
      tabs: [
        { key: 'expense', name: '支出' },
        { key: 'income', name: '收入' },
        { key: 'wish', name: '愿望' }
      ],
      selectedYm: '',
      viewMode: 'flow',
      statMode: 'category',
      recordShow: false,
      editItem: null,
      dialogTabs: ['expense'],
      dialogDefault: 'expense',
      presetTargetId: ''
    }
  },
  computed: {
    maps() { return metaMaps(this.store.meta) },
    theme() { return themeState.current },
    ym() {
      const d = new Date()
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
    },
    activeYm() { return this.selectedYm || this.ym },
    canNextMonth() { return this.activeYm < this.ym },
    selectedMonthLabel() {
      const [y, m] = this.activeYm.split('-')
      return y + '年' + Number(m) + '月'
    },
    monthExpenses() {
      const ym = this.activeYm
      return (this.store.expenses || []).filter((e) => String(e.expenseDate || '').slice(0, 7) === ym)
    },
    monthIncomes() {
      const ym = this.activeYm
      return (this.store.incomes || []).filter((it) => String(it.incomeDate || '').slice(0, 7) === ym)
    },
    monthExpenseTotal() {
      return this.monthExpenses.reduce((n, e) => n + Number(e.amount || 0), 0)
    },
    monthIncomeTotal() {
      return this.monthIncomes.reduce((n, it) => n + Number(it.amount || 0), 0)
    },
    balanceText() {
      const diff = this.monthIncomeTotal - this.monthExpenseTotal
      return diff < 0 ? '-¥' + fmtMoney(Math.abs(diff)) : '¥' + fmtMoney(diff)
    },
    statsCount() {
      return this.monthExpenses.length
    },
    statsDays() {
      const [y, m] = this.activeYm.split('-').map(Number)
      return new Date(y, m, 0).getDate()
    },
    statsDailyAvg() {
      return this.statsDays > 0 ? this.monthExpenseTotal / this.statsDays : 0
    },
    statsRanking() {
      const totals = {}
      this.monthExpenses.forEach((e) => {
        const k = e.category || 'other'
        totals[k] = (totals[k] || 0) + Number(e.amount || 0)
      })
      const total = this.monthExpenseTotal || 0
      const palette = ['#4f9cf9', '#c5a3ff', '#8fe3bb', '#ffd56b', '#ff9f7a', '#7dd3fc']
      return Object.keys(totals)
        .filter((k) => totals[k] > 0)
        .map((k) => {
          const amount = totals[k]
          const pct = total > 0 ? (amount / total) * 100 : 0
          const name = this.catName(k)
          return {
            key: k,
            name,
            icon: this.catIcon(name, k),
            amount,
            percent: pct,
            percentText: pct.toFixed(1),
            barWidth: Math.max(2, pct)
          }
        })
        .sort((a, b) => b.amount - a.amount)
        .map((it, idx) => ({ ...it, color: palette[idx % palette.length] }))
    },
    statsLegend() {
      const list = this.statsRanking
      if (list.length <= 5) return list
      const top = list.slice(0, 4)
      const restAmount = list.slice(4).reduce((n, it) => n + it.amount, 0)
      const total = this.monthExpenseTotal || 0
      const pct = total > 0 ? (restAmount / total) * 100 : 0
      return top.concat([{
        key: '__other',
        name: '其他',
        icon: this.catIcon('其他', 'other'),
        amount: restAmount,
        percent: pct,
        percentText: pct.toFixed(1),
        barWidth: Math.max(2, pct),
        color: '#ff9f7a'
      }])
    },
    expenseGroups() {
      return this.groupBy(this.monthExpenses, 'expenseDate', 'createdAt', 'expense')
    },
    incomeGroups() {
      return this.groupBy(this.monthIncomes, 'incomeDate', 'createdAt', 'income')
    },
    currentTargets() {
      return this.store.wishes
    },
    wishCount() {
      return this.currentTargets.length
    },
    wishSavedTotal() {
      return this.currentTargets.reduce((n, w) => n + Number(w.savedAmount || 0), 0)
    },
    wishTargetTotal() {
      return this.currentTargets.reduce((n, w) => n + Number(w.targetAmount || 0), 0)
    },
    wishDoneCount() {
      return this.currentTargets.filter((w) => this.pct(w) >= 100).length
    },
    wishProgress() {
      const total = this.wishTargetTotal
      if (total <= 0) return 0
      return Math.min(100, Math.round((this.wishSavedTotal / total) * 100))
    }
  },
  watch: {
    viewMode(v) {
      if (v === 'stats') this.$nextTick(() => setTimeout(() => this.drawDonut(), 60))
    },
    statsLegend() {
      if (this.viewMode === 'stats') this.$nextTick(() => setTimeout(() => this.drawDonut(), 30))
    }
  },
  onLoad() {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navTitleStyle = 'height:' + nav.navBar + 'px'
    loadAll()
  },
  onShow() {
    // #ifdef MP
    try { uni.hideTabBar({ animation: false, fail() {} }) } catch (e) {}
    // #endif
    const pendView = this.store.recordsView
    const pendCat = this.store.recordsCategory
    if (pendView === 'flow' || pendView === 'stats') {
      this.viewMode = pendView
      this.store.recordsView = ''
    }
    if (pendCat) {
      this.store.recordsCategory = ''
      if (this.viewMode === 'stats') {
        const cat = pendCat
        const goCat = (retry = 0) => {
          setTimeout(() => {
            uni.navigateTo({
              url: '/pages/category-detail/index?ym=' + encodeURIComponent(this.activeYm) + '&category=' + encodeURIComponent(cat),
              fail: () => { if (retry < 4) setTimeout(() => goCat(retry + 1), 250) }
            })
          }, retry === 0 ? 300 : 0)
        }
        goCat()
      }
    }
    if (this.store.recordsYm && this.store.recordsYm <= this.ym) this.selectedYm = this.store.recordsYm
    if (this.store.ready) loadAll()
    if (this.viewMode === 'stats') this.$nextTick(() => setTimeout(() => this.drawDonut(), 80))
  },
  onPullDownRefresh() {
    loadAll(true).then(() => uni.stopPullDownRefresh())
  },
  methods: {
    drawDonut() {
      const list = this.statsLegend || []
      if (!list.length) return
      const size = uni.upx2px(260)
      const lw = uni.upx2px(34)
      const r = (size - lw) / 2
      const cx = size / 2
      const cy = size / 2
      const total = list.reduce((n, it) => n + Number(it.amount || 0), 0)
      if (total <= 0) return
      const TAU = Math.PI * 2
      const cap = Math.asin(Math.min(1, (lw / 2) / r))
      const gap = TAU * 0.012
      const ctx = uni.createCanvasContext('statsDonut', this)
      ctx.clearRect(0, 0, size, size)
      ctx.setLineWidth(lw)
      ctx.setLineCap('round')
      let acc = -Math.PI / 2
      list.forEach((it) => {
        const share = Number(it.amount || 0) / total
        const start = acc
        const end = start + share * TAU
        acc = end
        const s = start + cap + gap / 2
        const e = end - cap - gap / 2
        ctx.beginPath()
        ctx.setStrokeStyle(it.color)
        if (e > s) {
          ctx.arc(cx, cy, r, s, e, false)
        } else {
          const mid = (start + end) / 2
          ctx.arc(cx, cy, r, mid - 0.01, mid + 0.01, false)
        }
        ctx.stroke()
      })
      ctx.draw()
    },
    fmt: (v) => Number(v || 0).toFixed(2),
    fmtMoney,
    openCategory(it) {
      uni.navigateTo({
        url: `/pages/category-detail/index?ym=${this.activeYm}&category=${it.key}`
      })
    },
    catIcon,
    catTone,
    catToneByKey,
    catName(k) { const m = this.maps.categoryMap; return m[k] ? m[k].name : '其他' },
    catColor(k) { const m = this.maps.categoryMap; return m[k] ? m[k].color : '#94a3b8' },
    toneFromCat(k) {
      const hex = String(this.catColor(k) || '')
      const m = /^#([0-9a-fA-F]{6})$/.exec(hex)
      if (!m) return this.catToneByKey(k, this.theme)
      const n = parseInt(m[1], 16)
      const r = (n >> 16) & 255
      const g = (n >> 8) & 255
      const b = n & 255
      return `rgba(${r}, ${g}, ${b}, 0.16)`
    },
    accName(k) { const m = this.maps.accountMap; return m[k] || k },
    sourceName(k) { const m = this.maps.sourceMap; return m[k] || '其他' },
    shiftMonth(delta) {
      const [y, m] = this.activeYm.split('-').map(Number)
      const d = new Date(y, m - 1 + delta, 1)
      const next = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
      if (next > this.ym) return
      this.selectedYm = next
      this.store.recordsYm = next
    },
    onMonthPick(e) {
      const v = e && e.detail && e.detail.value
      if (v && /^\d{4}-\d{2}$/.test(v) && v <= this.ym) {
        this.selectedYm = v
        this.store.recordsYm = v
      }
    },
    prevMonth() { this.shiftMonth(-1) },
    nextMonth() {
      if (!this.canNextMonth) return
      this.shiftMonth(1)
    },
    openRecord() {
      this.editItem = null
      this.dialogTabs = ['expense', 'income', 'repayment', 'saving']
      this.dialogDefault = 'expense'
      this.presetTargetId = ''
      this.recordShow = true
    },
    openSaveFor(w) {
      this.editItem = null
      this.dialogTabs = ['saving']
      this.dialogDefault = 'saving'
      this.presetTargetId = w && w._id ? w._id : ''
      this.recordShow = true
    },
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
      return Object.keys(map).sort((a, b) => (a < b ? 1 : -1)).map((d) => {
        const g = map[d]
        g.items.sort((a, b) => String(a[timeField] || '') < String(b[timeField] || '') ? 1 : -1)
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
.page-wrap {
  padding-top: 24rpx;
  padding-bottom: calc(140rpx + env(safe-area-inset-bottom));
}
.top {
  padding: 0 $sp-6;
}
.nav-row {
  display: flex;
  align-items: center;
  justify-content: center;
}
.nav-title {
  color: var(--text-main, $text-main);
  font-size: $fs-nav;
  font-weight: 800;
  display: flex;
  align-items: center;
}
.theme-b .nav-title {
  color: #2b2b2b;
  letter-spacing: 2rpx;
}
.month-bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  margin: 20rpx $sp-6 0;
  padding: 0 8rpx;
}
.month-picker { justify-self: start; }
.month-cur {
  display: flex;
  align-items: center;
  gap: 8rpx;
}
.view-seg {
  display: inline-flex;
  align-items: center;
  padding: 4rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 4rpx 14rpx rgba(59, 130, 246, 0.08);
}
.vs-item {
  height: 48rpx;
  padding: 0 24rpx;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  font-weight: 700;
  color: var(--text-sub, $text-sub);
  white-space: nowrap;
  transition: all 0.18s ease;
}
.vs-item.on {
  background: var(--primary-btn-bg, $brand);
  color: var(--primary-btn-text, #fff);
  box-shadow: var(--shadow-soft, none);
}
.theme-b .view-seg { background: #fff4d6; box-shadow: none; }
.month-label {
  font-size: 30rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
  white-space: nowrap;
}
.month-caret {
  font-size: 24rpx;
  line-height: 1;
  color: var(--text-sub, $text-sub);
  margin-top: 4rpx;
}
.month-arrows { display: flex; gap: 16rpx; justify-self: end; }
.ma-btn {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: #eaf2ff;
  color: #3b82f6;
  font-size: 26rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
.ma-btn.disabled { opacity: 0.4; }
.theme-b .month-label { color: #2b2b2b; }
.theme-b .ma-btn {
  background: #fff4d6;
  border: none;
  color: #2b2b2b;
  box-shadow: none;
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
}
.sum-hero.is-expense .sc-label { color: #ef4444; }
.sum-hero.is-income .sc-label { color: #22c55e; }
.sum-hero.is-wish .sc-label { color: #3b82f6; }
.theme-a .sum-hero .sc-label { color: #ffffff; }
.theme-b .sc-label { background: rgba(255, 244, 214, 0.85); }
.theme-b .sum-hero.is-wish .sc-label { color: #2b2b2b; }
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
.sh-wish-meta,
.sh-balance-line {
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
.theme-b .sh-mascot {
  filter: none;
}
/* 统计视图 */
.stats-card {
  margin: 24rpx $sp-6 0;
  padding: 28rpx 32rpx;
  border-radius: var(--radius-card, $radius-card);
  background: var(--card, $card);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, 0 8rpx 24rpx rgba(40, 70, 120, 0.06));
}
.stats-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18rpx;
}
.stats-title {
  font-size: 32rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.stat-seg {
  display: inline-flex;
  align-items: center;
  padding: 4rpx;
  border-radius: 999rpx;
  background: var(--card-soft, #f1f7ff);
}
.ss-item {
  height: 48rpx;
  padding: 0 22rpx;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22rpx;
  font-weight: 700;
  color: var(--text-sub, $text-sub);
  white-space: nowrap;
}
.ss-item.on {
  background: var(--primary-btn-bg, $brand);
  color: var(--primary-btn-text, #fff);
}
.donut-wrap {
  display: flex;
  align-items: center;
  gap: 32rpx;
  padding: 8rpx 0 4rpx;
}
.donut {
  width: 260rpx;
  height: 260rpx;
  position: relative;
  flex-shrink: 0;
}
.donut-canvas {
  width: 260rpx;
  height: 260rpx;
  display: block;
}
.legend {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}
.legend-row {
  display: flex;
  align-items: center;
  font-size: 24rpx;
  font-weight: 700;
  color: var(--text-main, $text-main);
}
.legend-dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  margin-right: 16rpx;
  flex-shrink: 0;
}
.legend-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.legend-val {
  color: var(--text-sub, $text-sub);
  white-space: nowrap;
  margin-left: 12rpx;
}
.rank-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}
.rank-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
}
.rank-ico {
  width: 76rpx;
  height: 76rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  flex-shrink: 0;
}
.rank-main {
  flex: 1;
  min-width: 0;
}
.rank-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16rpx;
}
.rank-name {
  font-size: 26rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.rank-amt {
  font-size: 26rpx;
  font-weight: 900;
  color: var(--text-main, $text-main);
  white-space: nowrap;
}
.rank-pct {
  margin-top: 4rpx;
  font-size: 20rpx;
  color: var(--text-muted, $text-muted);
}
.rank-track {
  height: 10rpx;
  margin-top: 10rpx;
  border-radius: 999rpx;
  background: var(--line-soft, #eef4fc);
  overflow: hidden;
}
.rank-fill {
  height: 100%;
  border-radius: 999rpx;
}
.rk-arrow {
  font-size: 34rpx;
  color: var(--text-muted, #b8c4d6);
  flex-shrink: 0;
}
.stats-empty {
  padding: 48rpx 0;
  text-align: center;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
}
.tab-row {
  display: flex;
  gap: 14rpx;
  margin: 20rpx $sp-6 0;
}.tab-item {
  flex: 1;
  text-align: center;
  padding: 14rpx 0;
  font-size: $fs-sub;
  font-weight: 600;
  color: var(--text-sub, $text-sub);
  background: var(--card-soft, $line);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  border-radius: var(--radius-pill, $radius-pill);
  transition: all 0.18s ease;
  &.on {
    background: var(--primary-btn-bg, $brand);
    color: var(--primary-btn-text, #fff);
    font-weight: 700;
  }
}
.body { padding: $sp-5 $sp-6; }
.day-group {
  margin-bottom: $sp-5;
  padding-left: 26rpx;
  position: relative;
}
.day-group::before {
  content: '';
  position: absolute;
  left: 7rpx;
  top: 26rpx;
  bottom: 0;
  width: 2rpx;
  background: var(--line, $line);
}
.day-group:last-child::before { display: none; }
.day-head {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: $sp-1 0 $sp-2;
}
.tl-dot {
  position: absolute;
  left: -26rpx;
  top: 50%;
  margin-top: -8rpx;
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: var(--brand, $brand);
  border: 3rpx solid var(--card, #fff);
  box-sizing: border-box;
}
.tl-dot.inc { background: #22c55e; }
.tl-dot { background: #ef4444; }
.day-left {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.day-date {
  font-size: $fs-body;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.day-right { display: flex; gap: $sp-4; font-size: 28rpx; }
.ds-exp { color: #ef4444; font-weight: 700; }
.ds-inc { color: #22c55e; font-weight: 700; }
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
  text-align: center;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34rpx;
  font-weight: 600;
  margin-right: $sp-4;
  flex-shrink: 0;
}
.income-dot { background: var(--brand-soft, $brand); }
.ri-main { flex: 1; min-width: 0; }
.ri-note {
  font-size: $fs-body;
  color: var(--text-main, $text-main);
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ri-sub { font-size: $fs-sub; color: var(--text-sub, $text-sub); margin-top: 6rpx; }
.ri-amount { font-size: $fs-action; font-weight: 700; flex-shrink: 0; }
.ri-amount.expense { color: #111827; }
.ri-amount.income { color: #111827; }
.theme-b .ri-amount { font-weight: 900; }
.empty { text-align: center; color: var(--text-muted, $text-muted); font-size: $fs-sub; padding: 80rpx 0; }
/* 愿望卡片 */
.wish-card {
  position: relative;
  padding: 32rpx 32rpx 28rpx;
  border-radius: 32rpx;
  background: var(--card, $card);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, 0 8rpx 24rpx rgba(40, 70, 120, 0.06));
}
.wish-card + .wish-card { margin-top: 24rpx; }
.wc-head { display: flex; align-items: flex-start; gap: 24rpx; }
.wc-ico {
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 32rpx;
  font-weight: 800;
  background: #eaf2ff;
  color: #3b82f6;
}
.wc-main { flex: 1; min-width: 0; }
.wc-name {
  font-size: 30rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.wc-sub {
  margin-top: 6rpx;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.wc-more {
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  background: #f2f5fa;
  color: #9aa7b8;
  font-size: 26rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  line-height: 1;
}
.wc-actions {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex-shrink: 0;
}
.wc-amts {
  margin-top: 24rpx;
  display: flex;
  align-items: baseline;
  gap: 10rpx;
}
.wc-saved {
  font-size: 48rpx;
  font-weight: 900;
  line-height: 1.05;
  color: var(--text-main, $text-main);
}
.wc-total {
  font-size: 24rpx;
  font-weight: 700;
  color: var(--text-muted, $text-muted);
}
.wc-pct {
  margin-left: auto;
  font-size: 24rpx;
  font-weight: 800;
  color: var(--brand-text, $brand);
}
.wc-track {
  margin-top: 20rpx;
  height: 16rpx;
  border-radius: 999rpx;
  background: #eaf0f8;
  overflow: hidden;
}
.wc-fill {
  height: 100%;
  border-radius: 999rpx;
  background: linear-gradient(90deg, #7dbeff, #3b82f6);
}
/* 首个愿望重点卡 */
.wish-card.feat {
  padding: 36rpx 36rpx 32rpx;
  background: var(--hero-bg, linear-gradient(135deg, #7dbeff 0%, #4f9cf9 55%, #3b82f6 100%));
  box-shadow: 0 16rpx 36rpx rgba(59, 130, 246, 0.18);
}
.feat .wc-ico {
  background: rgba(255, 255, 255, 0.24);
  color: #fff;
  border: 2rpx solid rgba(255, 255, 255, 0.35);
}
.feat .wc-name { color: var(--hero-text, #fff); font-size: 34rpx; }
.feat .wc-sub { color: var(--hero-sub, rgba(255, 255, 255, 0.82)); }
.feat .wc-more { background: rgba(255, 255, 255, 0.22); color: var(--hero-text, #fff); }
.feat .wc-saved { color: var(--hero-text, #fff); font-size: 56rpx; }
.feat .wc-total { color: var(--hero-sub, rgba(255, 255, 255, 0.8)); }
.feat .wc-pct { color: var(--hero-text, #fff); }
.feat .wc-track { background: rgba(255, 255, 255, 0.25); }
.feat .wc-fill { background: var(--hero-text, #fff); }
.wc-btn {
  height: 80rpx;
  margin-bottom: 24rpx;
  border-radius: 999rpx;
  background: var(--card, #fff);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, 0 8rpx 24rpx rgba(59, 130, 246, 0.12));
  color: #2f7df6;
  font-size: 28rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
}
.wc-plus {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background: #2f7df6;
  color: #fff;
  font-size: 24rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
.wc-buy {
  height: 52rpx;
  padding: 0 20rpx;
  border-radius: 999rpx;
  background: var(--brand, #3b82f6);
  color: #fff;
  font-size: 24rpx;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
}/* B 奶油黄主题 */
.theme-b .wc-ico { background: #fff4d6; color: #2b2b2b; border: none; }
.theme-b .wc-more { background: #fff4d6; color: #2b2b2b; border: none; }
.theme-b .wc-track { background: #f1e7c9; }
.theme-b .wc-pct { color: #2b2b2b; }
.theme-b .wish-card.feat { box-shadow: none; }
.theme-b .feat .wc-ico,
.theme-b .feat .wc-more { background: #fffdf6; color: #2b2b2b; border: none; }
.theme-b .feat .wc-track { background: rgba(43, 43, 43, 0.12); }
.theme-b .feat .wc-fill { background: #2b2b2b; }
.theme-b .wc-btn {
  background: #fff4d6;
  border: none;
  color: #2b2b2b;
  box-shadow: none;
}
.theme-b .wc-plus { background: #2b2b2b; color: #fff; }
.theme-b .wc-buy { background: #2b2b2b; color: #fff; }
.theme-b .feat .wc-buy { background: #fffdf6; color: #2b2b2b; border: none; }</style>