<script>
// #ifdef MP-WEIXIN
import { initCloud } from '@/mp/api/index.mp.js'
// #endif

export default {
  onLaunch() {
    // 初始化云开发
    // #ifdef MP-WEIXIN
    try {
      initCloud()
    } catch (e) {
      console.error('云开发初始化失败', e)
    }
    // #endif
  },
  onShow() {},
  onHide() {}
}
</script>

<style lang="scss">
/* 全局基础样式 */
page {
  background: $bg;
  color: $text-main;
  font-size: $fs-body;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
}

view, text, button, input, scroll-view {
  box-sizing: border-box;
}

button::after {
  border: none;
}

.page-wrap {
  min-height: 100vh;
  padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
}

/* H5 宽屏限制最大宽度并居中；小程序屏宽本就窄，max-width 不生效 */
#app {
  max-width: 480px;
  min-height: 100vh;
  margin: 0 auto;
}

.card {
  background: $card;
  border-radius: $radius;
}

.muted {
  color: $text-muted;
}

.amount {
  font-variant-numeric: tabular-nums;
}

/* 通用按钮 */
.btn-primary {
  background: $expense;
  color: #fff;
  border-radius: $radius-pill;
  font-size: $fs-action;
  font-weight: 600;
}
.btn-income {
  background: $brand;
  color: #fff;
  border-radius: 999rpx;
}
.btn-ghost {
  background: $line;
  color: $text-sub;
  border-radius: 999rpx;
}

/* 顶部安全区 */
.status-bar {
  width: 100%;
}

/* 底部原生导航栏（仅 H5 生效；小程序走微信原生 tabBar）。
   外层保持全宽 fixed 贴底，不用 transform 居中——否则外层会成为内层 fixed 的包含块，导致内层塌缩。
   居中改由内层 .uni-tabbar 限宽 480px + margin:0 auto 实现。 */
.uni-tabbar-bottom {
  padding: 12rpx 0;
}
.uni-tabbar-bottom .uni-tabbar {
  max-width: 480px;
  margin: 0 auto;
}
.uni-tabbar__icon {
  width: 32px;
  height: 32px;
  margin-top: 0;
}
.uni-tabbar__label {
  font-size: 24rpx;
}
</style>
