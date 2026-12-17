<script>
// #ifdef MP
import { initCloud } from '@/mp/api/index.mp.js'
// #endif
import { applyTabBar, themeState } from '@/shared/theme.js'
// #ifdef H5
import { bootLoad } from '@/h5/store.h5.js'
// #endif

export default {
  onLaunch() {
    // 恢复上次选择的双主题，并同步 tabBar 颜色
    try {
      applyTabBar(themeState.current)
    } catch (e) {}
    // #ifdef MP
    try {
      initCloud()
    } catch (e) {
      console.error('云开发初始化失败', e)
    }
    // #endif
    // H5 本地账本：启动即加载一次，避免首页首屏空白
    // #ifdef H5
    try {
      bootLoad()
    } catch (e) {}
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

/* ============================================================
   双主题 CSS 变量
   A · 晴空蓝（home-A）：浅蓝渐变底 + 白卡 + 亮蓝主色 + 柔阴影
   B · 奶油黄（home-B）：奶油米黄纸底 + 黑描边 + 硬阴影 + 贴纸色
   页面根节点加 class="theme-a" / "theme-b" 即可整体切换
   ============================================================ */
.theme-a {
  --bg: #eaf4ff;
  --bg-grad: linear-gradient(180deg, #d6e8ff 0%, #e9f3ff 30%, #f6fbff 100%);
  --card: #ffffff;
  --card-soft: #f3f8ff;
  --card-inset: #ffffff;
  --text-main: #1f2937;
  --text-sub: #64748b;
  --text-muted: #94a3b8;
  --brand: #3b82f6;
  --brand-2: #6fb6ff;
  --brand-soft: rgba(59, 130, 246, 0.12);
  --brand-text: #3b82f6;
  --brand-contrast: #ffffff;
  --income: #22c55e;
  --income-amt: #22c55e;
  --expense-amt: #ef4444;
  --danger: #ef4444;
  --line: #e6f0fc;
  --line-soft: #f2f8ff;
  --radius-card: 36rpx;
  --radius-sub: 28rpx;
  --radius-chip: 20rpx;
  --radius-pill: 999rpx;
  --stroke: transparent;
  --stroke-w: 0rpx;
  --shadow-card: 0 12rpx 32rpx rgba(59, 130, 246, 0.12);
  --shadow-soft: 0 8rpx 22rpx rgba(59, 130, 246, 0.08);
  --hero-bg: linear-gradient(135deg, #7dbeff 0%, #4f9cf9 55%, #3b82f6 100%);
  --hero-text: #ffffff;
  --hero-sub: rgba(255, 255, 255, 0.86);
  --hero-pill-bg: rgba(255, 255, 255, 0.22);
  --hero-pill-text: #ffffff;
  --summary-label-bg: rgba(255, 255, 255, 0.28);
  --summary-label-expense: #ffffff;
  --summary-label-income: #ffffff;
  --summary-label-wish: #ffffff;
  --sk-base: #e5eef9;
  --sk-soft: #edf3fa;
  --sk-strong: #cfddec;
  --sk-shine: rgba(255, 255, 255, 0.72);
  --sk-hero-bar: rgba(255, 255, 255, 0.38);
  --sk-hero-strong: rgba(255, 255, 255, 0.80);
  --sk-hero-soft: rgba(255, 255, 255, 0.28);
  --hero-stat-bg: #ffffff;
  --hero-stat-stroke: transparent;
  --hero-stat-divider: #edf3fb;
  --hero-stat-text: #1f2937;
  --hero-stat-sub: #64748b;
  --mascot-card-bg: linear-gradient(135deg, #9ed0ff, #5aa8ff);
  --mascot-card-text: #ffffff;
  --mascot-card-stroke: transparent;
  --highlight-bg: transparent;
  --outline-w: 0px;
  --outline-c: transparent;
  --icon-radius: 50%;
  --icon-border: transparent;
  --icon-border-w: 0rpx;
  --icon-shadow: none;
  --primary-btn-bg: #3b82f6;
  --primary-btn-text: #ffffff;
  --seg-bg: #eef4ff;
  --seg-on-bg: #3b82f6;
  --seg-on-text: #ffffff;
  --bank-bg: linear-gradient(135deg, #6fb6ff 0%, #3b82f6 100%);
  --bank-text: #ffffff;
  --cta-bg: #e3f0ff;
  --cta-text: #1f2937;
  --cta-btn-bg: #3b82f6;
  --cta-btn-text: #ffffff;
  --cta-stroke: transparent;
  --footer-bg: #dcecff;
  --footer-text: #3a6ea8;
  --tab-bg: #ffffff;
}

.theme-b {
  --bg: #fff8e8;
  --bg-grad: repeating-linear-gradient(0deg, rgba(214, 190, 140, 0.10) 0rpx, rgba(214, 190, 140, 0.10) 2rpx, transparent 2rpx, transparent 56rpx),
    linear-gradient(180deg, #fff0c9 0%, #fff6e2 36%, #fffaf0 100%);
  --card: #fffdf6;
  --card-soft: #fff4d6;
  --card-inset: #ffffff;
  --text-main: #2b2b2b;
  --text-sub: #7a6c5b;
  --text-muted: #a3937e;
  --brand: #ffc83d;
  --brand-2: #ffe066;
  --brand-soft: #fff0b3;
  --brand-text: #2b2b2b;
  --brand-contrast: #2b2b2b;
  --income: #ff6b35;
  --income-amt: #ff6b35;
  --expense-amt: #d9485f;
  --danger: #ef4444;
  --line: #e9ddc4;
  --line-soft: #f8eed8;
  --radius-card: 32rpx;
  --radius-sub: 24rpx;
  --radius-chip: 20rpx;
  --radius-pill: 999rpx;
  --stroke: transparent;
  --stroke-w: 0rpx;
  --shadow-card: none;
  --shadow-soft: none;
  --hero-bg: linear-gradient(180deg, #fff4d2 0%, #ffe9a8 100%);
  --hero-text: #2b2b2b;
  --hero-sub: #7a6c5b;
  --hero-pill-bg: #ffffff;
  --hero-pill-text: #2b2b2b;
  --summary-label-bg: rgba(255, 244, 214, 0.85);
  --summary-label-expense: #ef4444;
  --summary-label-income: #22c55e;
  --summary-label-wish: #2b2b2b;
  --sk-base: #f3e6c9;
  --sk-soft: #faf1dc;
  --sk-strong: #e6d4ae;
  --sk-shine: rgba(255, 255, 255, 0.78);
  --sk-hero-bar: rgba(255, 255, 255, 0.72);
  --sk-hero-strong: rgba(255, 255, 255, 0.90);
  --sk-hero-soft: rgba(255, 255, 255, 0.52);
  --hero-stat-bg: #ffffff;
  --hero-stat-stroke: transparent;
  --hero-stat-divider: #f0e2c4;
  --hero-stat-text: #2b2b2b;
  --hero-stat-sub: #7a6c5b;
  --mascot-card-bg: #ffc83d;
  --mascot-card-text: #2b2b2b;
  --mascot-card-stroke: transparent;
  --highlight-bg: linear-gradient(180deg, transparent 58%, #ffe066 58%, #ffe066 92%, transparent 92%);
  --outline-w: 0px;
  --outline-c: transparent;
  --icon-radius: 24rpx;
  --icon-border: transparent;
  --icon-border-w: 0rpx;
  --icon-shadow: none;
  --primary-btn-bg: #2b2b2b;
  --primary-btn-text: #ffffff;
  --seg-bg: #fff1cf;
  --seg-on-bg: #2b2b2b;
  --seg-on-text: #ffffff;
  --bank-bg: linear-gradient(135deg, #ffd75e 0%, #ffc83d 100%);
  --bank-text: #2b2b2b;
  --cta-bg: #cfe8ff;
  --cta-text: #2b2b2b;
  --cta-btn-bg: #2b2b2b;
  --cta-btn-text: #ffffff;
  --cta-stroke: transparent;
  --footer-bg: #fff1cf;
  --footer-text: #7a6c5b;
  --tab-bg: #fffdf6;
}

.page-wrap {
  min-height: 100vh;
  padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
  background: var(--bg-grad, $bg);
  color: var(--text-main, $text-main);
  transition: background 0.25s ease;
}

/* H5 宽屏限制最大宽度并居中；小程序屏宽本就窄，max-width 不生效 */
#app {
  max-width: 480px;
  min-height: 100vh;
  margin: 0 auto;
}

.card {
  background: var(--card, $card);
  border-radius: var(--radius-card, $radius);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, none);
}

.muted {
  color: var(--text-muted, $text-muted);
}

.amount {
  font-variant-numeric: tabular-nums;
}

/* 通用按钮 */
.btn-primary {
  background: var(--primary-btn-bg, $expense);
  color: var(--primary-btn-text, #fff);
  border-radius: $radius-pill;
  font-size: $fs-action;
  font-weight: 600;
}
.btn-income {
  background: var(--brand, $brand);
  color: var(--brand-contrast, #fff);
  border-radius: 999rpx;
}
.btn-ghost {
  background: var(--line, $line);
  color: var(--text-sub, $text-sub);
  border-radius: 999rpx;
}

/* 顶部安全区 */
.status-bar {
  width: 100%;
}

/* 底部原生导航栏（小程序走微信原生 tabBar；H5 改用自绘组件 components/app-tabbar.vue 跟随双主题） */
/* #ifdef H5 */
.uni-tabbar-bottom {
  display: none !important;
}
/* #endif */
/* #ifndef H5 */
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
/* #endif */
</style>