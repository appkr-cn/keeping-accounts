<template>
  <view class="sum-hero" :class="'is-' + tone">
    <view class="sh-glow"></view>
    <view class="sh-main">
      <view v-if="$slots.label" class="sc-label">
        <slot name="label" />
      </view>
      <view class="sc-num amount">
        <slot />
      </view>
      <view v-if="$slots.sub" class="sh-sub">
        <slot name="sub" />
      </view>
    </view>
    <slot name="media">
      <image class="sh-mascot" :src="mediaSrc" mode="aspectFit" />
    </slot>
  </view>
</template>

<script>
// 全局公用蓝色汇总卡：标签 / 金额 / 说明 / 右侧形象均通过插槽注入
export default {
  name: 'GlobalSummaryCard',
  props: {
    // expense | income | wish
    tone: { type: String, default: 'expense' },
    mediaSrc: { type: String, default: '/static/mascot-dog.png' }
  }
}
</script>

<style lang="scss" scoped>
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
  background: var(--summary-label-bg, rgba(255, 255, 255, 0.28));
  box-sizing: border-box;
  font-size: 24rpx;
  font-weight: 800;
  line-height: 1;
  color: #ffffff;
  white-space: nowrap;
}
.sum-hero.is-expense .sc-label { color: var(--summary-label-expense, #ffffff); }
.sum-hero.is-income .sc-label { color: var(--summary-label-income, #ffffff); }
.sum-hero.is-wish .sc-label { color: var(--summary-label-wish, #ffffff); }
.sc-num {
  margin-top: 24rpx;
  font-size: 56rpx;
  font-weight: 900;
  line-height: 1.05;
  letter-spacing: -1.5rpx;
  color: var(--hero-text, #ffffff);
  white-space: nowrap;
}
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
.theme-b .sh-mascot {
  filter: none;
}
</style>