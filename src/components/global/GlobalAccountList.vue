<template>
  <view class="gal">
    <slot name="header">
      <view class="sec-head" :class="{ 'sec-head-dash': dashed }">
        <text class="sec-title">{{ title }}</text>
        <text class="sec-hint">{{ hint }}</text>
      </view>
    </slot>

    <view class="card acc-card">
      <template v-for="(it, idx) in items" :key="it.key || idx">
        <slot name="row" :item="it" :index="idx">
          <view class="acc-row" :class="{ tappable }" @tap="$emit('item-tap', it, idx)">
            <view class="acc-ico" :style="{ background: tone(it.key, offset + idx) }">{{ icon(it.key) }}</view>
            <view class="acc-main">
              <view class="acc-name">{{ it.name }}</view>
              <view class="acc-sub">{{ it.sub || '可用余额 · 点击可改' }}</view>
            </view>
            <view class="acc-val amount">¥{{ money(it) }}</view>
          </view>
        </slot>
      </template>
      <view v-if="!items || !items.length" class="acc-empty">
        <slot name="empty">{{ emptyText }}</slot>
      </view>
    </view>
  </view>
</template>

<script>
// 全局公用账户列表卡：标题、总额提示、账户行均支持插槽定制
export default {
  name: 'GlobalAccountList',
  props: {
    title: { type: String, default: '' },
    hint: { type: String, default: '' },
    items: { type: Array, default: () => [] },
    offset: { type: Number, default: 0 },
    dashed: { type: Boolean, default: false },
    tappable: { type: Boolean, default: true },
    emptyText: { type: String, default: '暂无账户' }
  },
  emits: ['item-tap'],
  methods: {
    money(it) {
      if (it && it.balanceText != null) return it.balanceText
      return Number((it && it.balance) || 0).toFixed(2)
    },
    icon(k) {
      if (k === 'wechat') return '💬'
      if (k === 'alipay') return '🅿️'
      if (k === 'unionpay') return '📲'
      if (k === 'ecny') return '🪙'
      if (k === 'cash') return '💵'
      if (String(k || '').indexOf('credit') >= 0) return '💳'
      return '🏦'
    },
    tone(k, i) {
      const tones = ['#d7ecff', '#d9f5e3', '#ffe9c7', '#e6e2ff']
      return tones[((Number(i) || 0) % tones.length + tones.length) % tones.length]
    }
  }
}
</script>

<style lang="scss" scoped>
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
.acc-row.tappable:active { background: var(--line, rgba(0, 0, 0, 0.04)); }
.acc-empty {
  text-align: center;
  color: var(--text-muted, $text-muted);
  font-size: $fs-sub;
  padding: 28rpx 0;
}
</style>