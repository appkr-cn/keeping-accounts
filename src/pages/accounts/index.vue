<template>
  <view class="page-wrap" :class="'theme-' + theme">
    <!-- 顶部 -->
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-row" :style="navTitleStyle">
        <view class="nav-title">账户</view>
      </view>
    </view>

    <view class="body">
      <!-- 总余额卡 -->
      <view class="hero">
        <view class="hero-deco a"></view>
        <view class="hero-deco b"></view>
        <view class="hero-main">
          <view class="hero-left">
            <view class="hero-label">总余额</view>
            <view class="hero-amount amount">
              <text class="hero-cur">¥</text>
              <text class="hero-int">{{ totalParts.int }}</text>
              <text class="hero-dec">.{{ totalParts.dec }}</text>
            </view>
            <view class="hero-sub">共 {{ store.balances.length }} 个账户</view>
          </view>
          <view class="mascot">
            <image class="mascot-coin" :src="coinSrc" mode="aspectFit" />
          </view>
        </view>
      </view>

      <!-- 银行账户（数据来自设置字典） -->
      <view class="sec-head">
        <text class="sec-title">银行账户</text>
        <text class="sec-hint">¥{{ fmt(bankTotal) }}</text>
      </view>
      <view class="card acc-card">
        <view class="acc-row tappable" v-for="(b, i) in bankList" :key="b.key" @tap="openBalanceEdit(b)">
          <view class="acc-ico" :style="{ background: accTone(b.key, i) }">{{ accIcon(b.key) }}</view>
          <view class="acc-main">
            <view class="acc-name">{{ b.name }}</view>
            <view class="acc-sub">可用余额 · 点击可改</view>
          </view>
          <view class="acc-val amount">¥{{ fmt(b.balance) }}</view>
        </view>
        <view v-if="!bankList.length" class="empty">暂无银行账户</view>
      </view>

      <!-- 电子钱包（数据来自设置字典） -->
      <view class="sec-head">
        <text class="sec-title">电子钱包</text>
        <text class="sec-hint">¥{{ fmt(walletTotal) }}</text>
      </view>
      <view class="card acc-card">
        <view class="acc-row tappable" v-for="(b, i) in walletList" :key="b.key" @tap="openBalanceEdit(b)">
          <view class="acc-ico" :style="{ background: accTone(b.key, i + 4) }">{{ accIcon(b.key) }}</view>
          <view class="acc-main">
            <view class="acc-name">{{ b.name }}</view>
            <view class="acc-sub">可用余额 · 点击可改</view>
          </view>
          <view class="acc-val amount">¥{{ fmt(b.balance) }}</view>
        </view>
        <view v-if="!walletList.length" class="empty">暂无电子钱包</view>
      </view>
      <!-- 信用卡待还 -->
      <view class="sec-head sec-head-dash">
        <text class="sec-title">信用卡待还</text>
        <text class="sec-hint">¥{{ fmt(creditTotal) }}</text>
      </view>
      <view class="card acc-card">
        <view class="credit-item" v-for="b in creditList" :key="b.key">
          <view class="acc-row tappable credit-row" @tap="toggleCredit(b.key)">
            <view class="acc-ico credit-ico">💳</view>
            <view class="acc-main">
              <view class="acc-name">{{ b.name }}</view>
              <view class="acc-sub">卡债 · 待还金额</view>
            </view>
            <view class="credit-right">
              <view class="acc-val amount debt">¥{{ fmt(debtOf(b)) }}</view>
              <text class="credit-arrow" :class="{ open: expandedCard === b.key }">›</text>
            </view>
          </view>
          <view v-if="expandedCard === b.key" class="repay-panel">
            <view v-if="paymentsOf(b.key).length">
              <view
                class="repay-item"
                v-for="p in paymentsOf(b.key)"
                :key="p._id"
                @longpress="onDeletePayment(p)"
              >
                <view class="repay-main">
                  <view class="repay-note">{{ p.note || '信用卡还款' }}</view>
                  <view class="repay-sub">{{ accName(p.sourceAccount) }} · {{ p.payDate }}</view>
                </view>
                <view class="repay-amt amount">-¥{{ fmt(p.amount) }}</view>
              </view>
            </view>
            <view v-else class="repay-empty">暂无还款记录</view>
          </view>
        </view>
        <view v-if="!creditList.length" class="empty">暂无信用卡</view>
      </view>
    </view>
    <!-- 填写当前余额弹窗（仅银行账户与电子钱包） -->
    <view v-if="balEdit.show" class="bal-mask" @tap="closeBalanceEdit">
      <view class="bal-dialog" @tap.stop>
        <view class="bal-title">修改当前余额</view>
        <view class="bal-account">{{ balEdit.name }}</view>
        <view class="bal-input-wrap">
          <text class="bal-cur">¥</text>
          <input class="bal-input amount" type="digit" v-model="balEdit.value" placeholder="请输入当前余额" focus />
        </view>
        <view class="bal-history-head">
          <text class="bal-history-title">余额修改记录</text>
          <text class="bal-history-count">共 {{ editHistory.length }} 条</text>
        </view>
        <view v-if="editHistory.length" class="bal-history">
          <view class="bal-history-item" v-for="h in editHistory" :key="h._id">
            <view class="bh-main">
              <view class="bh-amt">{{ h.kind === 'initial' ? '初始金额' : '当前余额' }} ¥{{ fmt(h.amount) }}</view>
              <view class="bh-sub" v-if="h.kind === 'initial'">{{ historyDate(h.createdAt) }} 创建</view>
              <view class="bh-sub" v-else>当前余额修改 · 换算初始金额 ¥{{ fmt(h.initialAmount) }}</view>
            </view>
            <view class="bh-time">
              <view>{{ historyDate(h.createdAt) }}</view>
              <view v-if="h.kind !== 'initial'">{{ historyTime(h.createdAt) }}</view>
            </view>
          </view>
        </view>
        <view v-else class="bal-history-empty">暂无记录</view>
        <view class="bal-tip">保存后追加一条新记录，历史记录只用于查看，不参与重复累加</view>
        <view class="bal-actions">
          <view class="bal-btn cancel" @tap="closeBalanceEdit">取消</view>
          <view class="bal-btn save" :class="{ disabled: balEdit.saving }" @tap="saveBalance">{{ balEdit.saving ? '保存中…' : '保存' }}</view>
        </view>
      </view>
    </view>
    <app-tabbar active="accounts" />
  </view>
</template>

<script>
// #ifdef H5
import { store, loadAll } from '@/h5/store.h5.js'
import { creditApi, balanceApi } from '@/h5/api/index.h5.js'
// #endif
// #ifdef MP
import { store, loadAll } from '@/mp/store.mp.js'
import { creditApi, balanceApi } from '@/mp/api/index.mp.js'
// #endif
import { metaMaps } from '@/shared/config.js'
import { getNav } from '@/shared/nav.js'
import { themeState, fmtMoney, catTone } from '@/shared/theme.js'
import AppTabbar from '@/components/app-tabbar.vue'

export default {
  components: {
    AppTabbar
  },
  data() {
    return {
      store,
      statusBarStyle: '',
      navTitleStyle: '',
      expandedCard: '',
      balEdit: { show: false, key: '', name: '', value: '', saving: false }
    }
  },
  computed: {
    maps() { return metaMaps(this.store.meta) },
    theme() { return themeState.current },
    coinSrc() {
      return '/static/mascot-dog.png'
    },
    totalParts() {
      const s = fmtMoney(this.store.totalBalance)
      const idx = s.lastIndexOf('.')
      if (idx < 0) return { int: s, dec: '00' }
      return { int: s.slice(0, idx), dec: s.slice(idx + 1) }
    },
    balanceMap() {
      const m = {}
      ;(this.store.balances || []).forEach((b) => { m[b.accountType] = Number(b.currentBalance || 0) })
      return m
    },
    // 三组列表均直接取自设置字典（银行账户 / 电子钱包 / 信用卡），余额按流水推算
    bankList() {
      const meta = this.store.meta || {}
      return (meta.accounts || []).map((a) => ({ key: a.key, name: a.name, balance: this.balanceMap[a.key] || 0 }))
    },
    walletList() {
      const meta = this.store.meta || {}
      return (meta.eWallets || []).map((a) => ({ key: a.key, name: a.name, balance: this.balanceMap[a.key] || 0 }))
    },
    creditList() {
      const meta = this.store.meta || {}
      return (meta.creditCards || []).map((x) => ({ key: x.key, name: x.name + '信用卡', balance: this.balanceMap[x.key] || 0 }))
    },
    bankTotal() { return this.bankList.reduce((n, b) => n + Number(b.balance || 0), 0) },
    walletTotal() { return this.walletList.reduce((n, b) => n + Number(b.balance || 0), 0) },
    creditTotal() { return this.creditList.reduce((n, b) => n + this.debtOf(b), 0) },
    editHistory() {
      if (!this.balEdit.show || !this.balEdit.key) return []
      return (this.store.balanceHistory || []).filter((h) => h.accountType === this.balEdit.key)
    }
  },  onLoad() {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navTitleStyle = 'height:' + nav.navBar + 'px'
    loadAll()
  },
  onShow() {
    // #ifdef MP
    try { uni.hideTabBar({ animation: false, fail() {} }) } catch (e) {}
    // #endif
    if (this.store.ready) loadAll()
  },
  onPullDownRefresh() {
    loadAll(true).then(() => uni.stopPullDownRefresh())
  },
  methods: {
    toggleCredit(key) {
      this.expandedCard = this.expandedCard === key ? '' : key
    },
    paymentsOf(cardType) {
      return (this.store.creditPayments || [])
        .filter((p) => p.cardType === cardType)
        .slice()
        .sort((a, b) => String(b.payDate || '').localeCompare(String(a.payDate || '')))
    },
    debtOf(b) { return Math.max(0, -Number((b && b.balance) || 0)) },
    fmt: (v) => Number(v || 0).toFixed(2),
    historyDate(iso) {
      const s = String(iso || '')
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
      const d = new Date(s)
      if (Number.isNaN(d.getTime())) return s
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const dd = String(d.getDate()).padStart(2, '0')
      return `${d.getFullYear()}-${mm}-${dd}`
    },
    historyTime(iso) {
      const d = new Date(iso)
      if (Number.isNaN(d.getTime())) return ''
      const hh = String(d.getHours()).padStart(2, '0')
      const mm = String(d.getMinutes()).padStart(2, '0')
      return `${hh}:${mm}`
    },
    accName(k) { const m = this.maps.accountMap; return m[k] || k },
    cardName(k) { const m = this.maps.cardMap; return m[k] || k },
    accIcon(k) {
      if (k === 'wechat') return '💬'
      if (k === 'alipay') return '🅿️'
      if (k === 'unionpay') return '📲'
      if (k === 'ecny') return '🪙'
      if (k === 'cash') return '💵'
      if (String(k || '').indexOf('credit') >= 0) return '💳'
      return '🏦'
    },
    accTone(k, i) {
      const tones = ['#d7ecff', '#d9f5e3', '#ffe9c7', '#e6e2ff']
      return tones[((Number(i) || 0) % tones.length + tones.length) % tones.length]
    },
    openBalanceEdit(b) {
      this.balEdit = { show: true, key: b.key, name: b.name, value: Number(b.balance || 0).toFixed(2), saving: false }
    },
    closeBalanceEdit() {
      if (this.balEdit.saving) return
      this.balEdit.show = false
    },
    async saveBalance() {
      if (this.balEdit.saving) return
      const raw = String(this.balEdit.value || '').trim()
      const n = Number(raw)
      if (!raw || !Number.isFinite(n) || n < 0) {
        uni.showToast({ icon: 'none', title: '请输入正确的余额金额' })
        return
      }
      this.balEdit.saving = true
      try {
        await balanceApi.set(this.balEdit.key, Math.round(n * 100) / 100)
        await loadAll(true)
        this.balEdit.show = false
        uni.showToast({ title: '余额已更新' })
      } catch (e) {
        uni.showToast({ icon: 'none', title: e.message || '保存失败' })
      } finally {
        this.balEdit.saving = false
      }
    },
    async onDeletePayment(p) {
      const r = await new Promise((res) => uni.showModal({ title: '删除该还款记录？', success: (x) => res(x.confirm) }))
      if (!r) return
      try {
        await creditApi.remove(p._id)
        uni.showToast({ title: '已删除' })
        loadAll(true)
      } catch (e) {
        uni.showToast({ icon: 'none', title: e.message || '删除失败' })
      }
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
  font-size: $fs-nav;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.body {
  padding: $sp-5 $sp-6 0;
}

/* 总余额卡 */
.hero {
  position: relative;
  overflow: hidden;
  padding: 32rpx 30rpx 30rpx;
  border-radius: var(--radius-card, $radius-card);
  background: var(--hero-bg);
  color: var(--hero-text);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, none);
}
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
.theme-b .hero-deco.a { background: rgba(255, 200, 61, 0.35); }
.theme-b .hero-deco.b { background: rgba(255, 255, 255, 0.5); }
.hero-main {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}
.hero-left { min-width: 0; flex: 1; }
.hero-label {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--hero-sub);
  letter-spacing: 1rpx;
}
.hero-amount {
  display: flex;
  align-items: baseline;
  margin-top: 12rpx;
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
.hero-cur { font-size: 34rpx; font-weight: 700; margin-right: 6rpx; opacity: 0.95; }
.hero-int { font-size: 76rpx; font-weight: 800; letter-spacing: -1rpx; }
.hero-dec { font-size: 38rpx; font-weight: 700; opacity: 0.92; }
.hero-sub {
  margin-top: 16rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--hero-sub);
}
.mascot {
  position: relative;
  width: 208rpx;
  height: 208rpx;
  flex-shrink: 0;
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

/* 分区标题 */
.sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 30rpx 4rpx 14rpx;
}
.sec-head-dash {
  margin-top: 40rpx;
  padding-top: 26rpx;
  border-top: 2rpx dashed var(--line, #d7dde6);
}
.theme-a .sec-head-dash {
  border-top-color: #a9c9f0;
}
.sec-title {
  font-size: 30rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.sec-hint {
  font-size: 28rpx;
  font-weight: 800;
  letter-spacing: 0.5rpx;
  color: var(--text-main, $text-main);
  font-variant-numeric: tabular-nums;
}
.theme-b .sec-hint { color: #2b2b2b; }
.acc-card {
  padding: 8rpx 24rpx;
}
.acc-row {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 22rpx 0;
  border-bottom: 1rpx solid var(--line-soft, $line-soft);
}
.theme-b .acc-row {
  border-bottom: 2rpx dashed #e4d5b7;
}
.acc-row:last-child { border-bottom: none; }
.acc-ico {
  width: 72rpx;
  height: 72rpx;
  border-radius: var(--icon-radius, 50%);
  border: var(--icon-border-w, 0rpx) solid var(--icon-border, transparent);
  box-shadow: var(--icon-shadow, none);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34rpx;
  line-height: 1;
  flex-shrink: 0;
}
.credit-ico {
  background: #ffe1e1;
}
.theme-b .credit-ico {
  background: #ffd6cc;
}
.acc-main { flex: 1; min-width: 0; }
.acc-name {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--text-main, $text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.acc-sub {
  margin-top: 4rpx;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
}
.acc-val {
  font-size: 30rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
  flex-shrink: 0;
}
.acc-val.debt { color: var(--danger, #ef4444); }
.empty {
  text-align: center;
  color: var(--text-muted, $text-muted);
  font-size: $fs-sub;
  padding: 28rpx 0;
}
.credit-item {
  border-bottom: 1rpx solid var(--line-soft, $line-soft);
}
.theme-b .credit-item {
  border-bottom: 2rpx dashed #e4d5b7;
}
.credit-item:last-child { border-bottom: none; }
.credit-item .acc-row {
  border-bottom: none;
}
.credit-row.tappable:active { background: var(--line, rgba(0, 0, 0, 0.04)); }
.credit-right {
  display: flex;
  align-items: center;
  gap: 10rpx;
  flex-shrink: 0;
}
.credit-arrow {
  font-size: 34rpx;
  line-height: 1;
  color: var(--text-muted, $text-muted);
  transition: transform 0.18s ease;
}
.credit-arrow.open {
  transform: rotate(90deg);
}
.repay-panel {
  margin: 0 0 20rpx 90rpx;
  padding: 4rpx 20rpx;
  border-radius: 20rpx;
  background: var(--card-soft, #f3f8ff);
}
.repay-item {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx 0;
  border-bottom: 1rpx dashed var(--line, $line);
}
.repay-item:last-child { border-bottom: none; }
.repay-main { flex: 1; min-width: 0; }
.repay-note {
  font-size: 26rpx;
  font-weight: 700;
  color: var(--text-main, $text-main);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.repay-sub {
  margin-top: 4rpx;
  font-size: 24rpx;
  color: var(--text-sub, $text-sub);
}
.repay-amt {
  flex-shrink: 0;
  font-size: 28rpx;
  font-weight: 800;
  color: var(--expense-amt, #ef4444);
}
.repay-empty {
  padding: 20rpx 0;
  text-align: center;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
}
/* 修改当前余额弹窗 */
.acc-row.tappable:active { background: var(--line, rgba(0, 0, 0, 0.04)); }
.bal-mask {
  position: fixed;
  left: 0; right: 0; top: 0; bottom: 0;
  z-index: 999;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48rpx 64rpx;
  overflow-y: auto;
}
.theme-b .bal-dialog { box-shadow: none; }
.bal-dialog {
  width: 100%;
  max-width: 620rpx;
  box-sizing: border-box;
  background: var(--card-bg, #fff);
  border-radius: 28rpx;
  padding: 36rpx 32rpx 28rpx;
  box-shadow: 0 24rpx 60rpx rgba(0, 0, 0, 0.18);
  max-height: 80vh;
  overflow-y: auto;
}
.bal-title {
  font-size: 34rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
  text-align: center;
}
.bal-account {
  margin-top: 8rpx;
  text-align: center;
  font-size: 26rpx;
  color: var(--text-sub, $text-sub);
}
.bal-input-wrap {
  margin-top: 28rpx;
  display: flex;
  align-items: center;
  padding: 18rpx 24rpx;
  border-radius: 20rpx;
  background: var(--bg, #f5f6f8);
  border: 2rpx solid var(--primary, #3b82f6);
}
.bal-cur {
  font-size: 34rpx;
  font-weight: 700;
  color: var(--text-main, $text-main);
  margin-right: 10rpx;
}
.bal-input {
  flex: 1;
  height: 56rpx;
  line-height: 56rpx;
  font-size: 40rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.bal-history-head {
  margin-top: 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.bal-history-title {
  font-size: 24rpx;
  font-weight: 800;
  color: var(--primary, #2563eb);
}
.bal-history-count {
  font-size: 24rpx;
  color: var(--text-sub, $text-sub);
}
.bal-history {
  margin-top: 12rpx;
  padding: 4rpx 22rpx;
  border-radius: 24rpx;
  background: var(--brand-soft, #f1f6ff);
  border: 2rpx dashed var(--line, #b9d3fb);
}
.bal-history-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
  padding: 16rpx 0;
}
.bal-history-item + .bal-history-item { border-top: 2rpx dashed var(--line, #c9dcf8); }
.bh-main { min-width: 0; flex: 1; }
.bh-amt {
  font-size: 30rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
  font-variant-numeric: tabular-nums;
}
.bh-sub {
  margin-top: 4rpx;
  font-size: 24rpx;
  color: var(--text-sub, $text-sub);
  line-height: 1.45;
}
.bh-time {
  flex-shrink: 0;
  text-align: right;
  font-size: 24rpx;
  color: var(--text-sub, $text-sub);
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
}
.bal-history-empty {
  margin-top: 12rpx;
  padding: 20rpx;
  text-align: center;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
}
.theme-b .bal-history { background: #fff7df; border-color: #d9bf7f; }
.theme-b .bal-history-title { color: #8a6516; }
.theme-b .bal-history-item + .bal-history-item { border-top-color: #ead8ae; }
.bal-tip {
  margin-top: 16rpx;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
  line-height: 1.5;
}
.bal-actions {
  display: flex;
  gap: 20rpx;
  margin-top: 28rpx;
}
.bal-btn {
  flex: 1;
  height: 76rpx;
  line-height: 76rpx;
  text-align: center;
  border-radius: 38rpx;
  font-size: 28rpx;
  font-weight: 700;
}
.bal-btn.cancel {
  background: var(--line, #eef0f3);
  color: var(--text-sub, $text-sub);
}
.bal-btn.save {
  background: var(--primary, #3b82f6);
  color: #fff;
}
.bal-btn.disabled { opacity: 0.6; }
</style>