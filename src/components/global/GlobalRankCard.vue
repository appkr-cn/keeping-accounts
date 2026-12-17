<template>
  <view class="stats-card g-rank-card">
    <view class="stats-head">
      <view class="stats-title">
        <slot name="title">{{ title }}</slot>
      </view>
      <slot name="extra" />
    </view>

    <view v-if="items && items.length" class="rank-list">
      <template v-for="(it, idx) in items" :key="it.key || idx">
        <slot name="row" :item="it" :index="idx">
          <view class="rank-row" @tap="$emit('item-tap', it, idx)">
            <view class="rank-ico" :style="{ background: it.iconTone }">{{ it.icon }}</view>
            <view class="rank-main">
              <view class="rank-top">
                <text class="rank-name">{{ it.name }}</text>
                <text class="rank-amt">¥{{ it.amountText }}</text>
              </view>
              <view class="rank-pct">占比 {{ it.percentText }}%</view>
              <view class="rank-track">
                <view class="rank-fill" :style="{ width: it.barWidth + '%', background: it.barColor }"></view>
              </view>
            </view>
            <text class="rk-arrow">›</text>
          </view>
        </slot>
      </template>
    </view>
    <view v-else class="stats-empty">
      <slot name="empty">{{ emptyText }}</slot>
    </view>
  </view>
</template>

<script>
// 全局公用排行卡：标题与每一行均支持插槽定制，默认按数据渲染图标 / 名称 / 金额 / 占比 / 进度条
export default {
  name: 'GlobalRankCard',
  props: {
    title: { type: String, default: '' },
    items: { type: Array, default: () => [] },
    emptyText: { type: String, default: '暂无数据' }
  },
  emits: ['item-tap']
}
</script>

<style lang="scss" scoped>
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
</style>