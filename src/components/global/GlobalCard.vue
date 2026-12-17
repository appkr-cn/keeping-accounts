<template>
  <view class="g-card card" :style="paddingStyle">
    <slot name="header" />
    <slot />
    <slot name="footer" />
  </view>
</template>

<script>
// 全局公用卡片壳：统一外边距、圆角、描边与主题变量，内容通过插槽注入
export default {
  name: 'GlobalCard',
  props: {
    padding: { type: String, default: '' }
  },
  computed: {
    paddingStyle() {
      return this.padding ? { padding: this.padding } : null
    }
  }
}
</script>

<style lang="scss" scoped>
.g-card {
  margin-top: 24rpx;
  padding: 28rpx;
}
</style>