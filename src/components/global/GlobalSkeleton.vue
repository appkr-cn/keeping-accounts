<template>
  <view class="gsk" :class="'gsk--' + variant">
    <view class="gsk-top">
      <view :style="statusBarStyle"></view>
      <view v-if="variant === 'home'" class="gsk-nav gsk-nav--home">
        <view class="gsk-sk gsk-brand"></view>
      </view>
      <view v-else class="gsk-nav">
        <view v-if="variant === 'category'" class="gsk-sk gsk-back"></view>
        <view class="gsk-sk gsk-title"></view>
      </view>
      <view v-if="variant === 'home'" class="gsk-action">
        <view class="gsk-sk gsk-tip"></view>
        <view class="gsk-sk gsk-add"></view>
      </view>
    </view>

    <!-- 首页 -->
    <view v-if="variant === 'home'" class="gsk-body">
      <view class="gsk-hero gsk-hero--home">
        <view class="gsk-hero-top">
          <view class="gsk-sk gsk-hero-label"></view>
          <view class="gsk-sk gsk-hero-month"></view>
        </view>
        <view class="gsk-hero-main">
          <view class="gsk-hero-left">
            <view class="gsk-sk gsk-hero-amount"></view>
            <view class="gsk-sk gsk-hero-pill"></view>
          </view>
          <view class="gsk-sk gsk-dog"></view>
        </view>
        <view class="gsk-hero-stats">
          <view class="gsk-hs" v-for="n in 3" :key="n">
            <view class="gsk-sk gsk-hs-ico"></view>
            <view class="gsk-sk gsk-hs-label"></view>
            <view class="gsk-sk gsk-hs-val"></view>
          </view>
        </view>
      </view>

      <view class="gsk-card gsk-quick">
        <view class="gsk-quick-item" v-for="n in 6" :key="n">
          <view class="gsk-sk gsk-quick-ico"></view>
          <view class="gsk-sk gsk-quick-name"></view>
          <view class="gsk-sk gsk-quick-amt"></view>
        </view>
      </view>

      <view class="gsk-card gsk-chart">
        <view class="gsk-sk gsk-sec-title"></view>
        <view class="gsk-bars">
          <view class="gsk-bar-col" v-for="(h, i) in barHeights" :key="i">
            <view class="gsk-sk gsk-bar" :style="{ height: h + 'rpx' }"></view>
            <view class="gsk-sk gsk-bar-label"></view>
          </view>
        </view>
      </view>

      <view class="gsk-card gsk-recent">
        <view class="gsk-head-row">
          <view class="gsk-sk gsk-sec-title"></view>
          <view class="gsk-sk gsk-sec-more"></view>
        </view>
        <view class="gsk-rec-row" v-for="n in 2" :key="n">
          <view class="gsk-sk gsk-ic-round"></view>
          <view class="gsk-rec-mid">
            <view class="gsk-sk gsk-line-main"></view>
            <view class="gsk-sk gsk-line-sub"></view>
          </view>
          <view class="gsk-sk gsk-line-amt"></view>
        </view>
      </view>
    </view>

    <!-- 记录 · 流水 -->
    <view v-else-if="variant === 'records'" class="gsk-body">
      <view class="gsk-monthbar">
        <view class="gsk-sk gsk-month"></view>
        <view class="gsk-seg"><view class="gsk-seg-on"></view></view>
        <view class="gsk-arrows">
          <view class="gsk-sk gsk-arrow"></view>
          <view class="gsk-sk gsk-arrow"></view>
        </view>
      </view>

      <view class="gsk-hero gsk-hero--summary">
        <view class="gsk-sk gsk-hero-label"></view>
        <view class="gsk-sk gsk-hero-amount"></view>
        <view class="gsk-sk gsk-hero-sub"></view>
        <view class="gsk-sk gsk-dog gsk-dog--sm"></view>
      </view>

      <view class="gsk-tabs">
        <view class="gsk-sk gsk-tab" v-for="n in 3" :key="n" :class="{ 'is-on': n === 1 }"></view>
      </view>

      <view class="gsk-timeline">
        <block v-for="g in 2" :key="g">
          <view class="gsk-date-row">
            <view class="gsk-sk gsk-date"></view>
            <view class="gsk-sk gsk-date-sum"></view>
          </view>
          <view class="gsk-card gsk-rec-card" v-for="n in (g === 1 ? 2 : 1)" :key="n">
            <view class="gsk-sk gsk-ic-round"></view>
            <view class="gsk-rec-mid">
              <view class="gsk-sk gsk-line-main"></view>
              <view class="gsk-sk gsk-line-sub"></view>
            </view>
            <view class="gsk-sk gsk-line-amt"></view>
          </view>
        </block>
      </view>
    </view>

    <!-- 记录 · 统计 -->
    <view v-else-if="variant === 'stats'" class="gsk-body">
      <view class="gsk-monthbar">
        <view class="gsk-sk gsk-month"></view>
        <view class="gsk-seg"><view class="gsk-seg-on gsk-seg-on--right"></view></view>
        <view class="gsk-arrows">
          <view class="gsk-sk gsk-arrow"></view>
          <view class="gsk-sk gsk-arrow"></view>
        </view>
      </view>

      <view class="gsk-hero gsk-hero--summary">
        <view class="gsk-sk gsk-hero-label"></view>
        <view class="gsk-sk gsk-hero-amount"></view>
        <view class="gsk-sk gsk-hero-sub"></view>
        <view class="gsk-sk gsk-dog gsk-dog--sm"></view>
      </view>

      <view class="gsk-card gsk-donut-card">
        <view class="gsk-head-row">
          <view class="gsk-sk gsk-sec-title"></view>
          <view class="gsk-sk gsk-mini-seg"></view>
        </view>
        <view class="gsk-donut-row">
          <view class="gsk-donut"></view>
          <view class="gsk-legend">
            <view class="gsk-legend-row" v-for="n in 5" :key="n">
              <view class="gsk-sk gsk-dot"></view>
              <view class="gsk-sk gsk-legend-name"></view>
              <view class="gsk-sk gsk-legend-val"></view>
            </view>
          </view>
        </view>
      </view>

      <view class="gsk-card gsk-rank-card">
        <view class="gsk-sk gsk-sec-title"></view>
        <view class="gsk-rank-row" v-for="n in 3" :key="n">
          <view class="gsk-sk gsk-rank-ico"></view>
          <view class="gsk-rank-mid">
            <view class="gsk-rank-top">
              <view class="gsk-sk gsk-line-main"></view>
              <view class="gsk-sk gsk-line-amt"></view>
            </view>
            <view class="gsk-sk gsk-rank-track">
              <view class="gsk-rank-fill" :style="{ width: (44 - (n - 1) * 10) + '%' }"></view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 账户 -->
    <view v-else-if="variant === 'accounts'" class="gsk-body">
      <view class="gsk-hero gsk-hero--account">
        <view class="gsk-sk gsk-hero-label"></view>
        <view class="gsk-sk gsk-hero-amount"></view>
        <view class="gsk-sk gsk-hero-sub"></view>
        <view class="gsk-sk gsk-dog"></view>
      </view>

      <view class="gsk-group" v-for="(rows, gi) in accountGroups" :key="gi">
        <view class="gsk-sec-row">
          <view class="gsk-sk gsk-sec-title"></view>
          <view class="gsk-sk gsk-sec-more"></view>
        </view>
        <view class="gsk-card gsk-acc-card">
          <view class="gsk-acc-row" v-for="n in rows" :key="n">
            <view class="gsk-sk gsk-ic-round"></view>
            <view class="gsk-rec-mid">
              <view class="gsk-sk gsk-line-main"></view>
              <view class="gsk-sk gsk-line-sub"></view>
            </view>
            <view class="gsk-sk gsk-line-amt"></view>
          </view>
        </view>
      </view>
    </view>

    <!-- 分类明细 -->
    <view v-else class="gsk-body">
      <view class="gsk-hero gsk-hero--summary">
        <view class="gsk-sk gsk-hero-label gsk-hero-label--wide"></view>
        <view class="gsk-sk gsk-hero-amount gsk-hero-amount--cat"></view>
        <view class="gsk-sk gsk-hero-sub"></view>
        <view class="gsk-sk gsk-dog gsk-dog--sm"></view>
      </view>

      <view class="gsk-list-head">
        <view class="gsk-sk gsk-sec-title"></view>
        <view class="gsk-sk gsk-month gsk-month--sm"></view>
      </view>

      <view class="gsk-timeline gsk-timeline--plain">
        <block v-for="g in 2" :key="g">
          <view class="gsk-date-row">
            <view class="gsk-sk gsk-date"></view>
            <view class="gsk-sk gsk-date-sum"></view>
          </view>
          <view class="gsk-card gsk-rec-card" v-for="n in 2" :key="n">
            <view class="gsk-sk gsk-ic-round"></view>
            <view class="gsk-rec-mid">
              <view class="gsk-sk gsk-line-main"></view>
              <view class="gsk-sk gsk-line-sub"></view>
            </view>
            <view class="gsk-sk gsk-line-amt"></view>
          </view>
        </block>
      </view>
    </view>

    <!-- 底部导航占位 -->
    <view v-if="showTabbar" class="gsk-tabbar">
      <view class="gsk-tb">
        <view class="gsk-tb-item" v-for="t in leftTabs" :key="t.key">
          <view class="gsk-sk gsk-tb-ico" :class="{ 'is-on': t.key === activeTab }"></view>
          <view class="gsk-sk gsk-tb-label"></view>
        </view>
        <view class="gsk-tb-spacer"></view>
        <view class="gsk-tb-item" v-for="t in rightTabs" :key="t.key">
          <view class="gsk-sk gsk-tb-ico" :class="{ 'is-on': t.key === activeTab }"></view>
          <view class="gsk-sk gsk-tb-label"></view>
        </view>
      </view>
      <view class="gsk-tb-plus">
        <view class="gsk-plus-bar gsk-plus-bar-h"></view>
        <view class="gsk-plus-bar gsk-plus-bar-v"></view>
      </view>
    </view>
  </view>
</template>

<script>
// 全局页面骨架屏：按页面类型复用同一套占位结构，首次加载 / 数据未就绪时展示
export default {
  name: 'GlobalSkeleton',
  props: {
    // home | records | stats | accounts | category
    variant: { type: String, default: 'home' },
    showTabbar: { type: Boolean, default: true },
    activeTab: { type: String, default: 'home' },
    statusBarStyle: { type: String, default: '' }
  },
  data() {
    return {
      barHeights: [72, 108, 86, 142, 64, 98, 120],
      accountGroups: [4, 2, 1],
      leftTabs: [{ key: 'home' }, { key: 'records' }],
      rightTabs: [{ key: 'accounts' }, { key: 'mine' }]
    }
  }
}
</script>

<style lang="scss" scoped>
.gsk {
  position: relative;
  min-height: 100vh;
  padding-bottom: calc(190rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}
.gsk--category {
  padding-bottom: calc(60rpx + env(safe-area-inset-bottom));
}

/* 基础占位与流光 */
.gsk-sk {
  position: relative;
  overflow: hidden;
  flex: none;
  background: var(--sk-base, #e5eef9);
  border-radius: 10rpx;
  box-sizing: border-box;
}
.gsk-sk::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0%, var(--sk-shine, rgba(255, 255, 255, 0.72)) 48%, transparent 100%);
  transform: translateX(-100%);
  animation: gsk-shimmer 1.45s infinite;
}
@keyframes gsk-shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

/* 顶部 */
.gsk-top {
  padding: 24rpx $sp-6 0;
  box-sizing: border-box;
}
.gsk--records .gsk-top,
.gsk--stats .gsk-top,
.gsk--accounts .gsk-top,
.gsk--category .gsk-top {
  padding-top: 0;
}
.gsk-nav {
  position: relative;
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.gsk-nav--home { justify-content: flex-start; }
.gsk-title { width: 176rpx; height: 38rpx; border-radius: 12rpx; background: var(--sk-strong, #cfddec); }
.gsk-brand { width: 184rpx; height: 40rpx; border-radius: 12rpx; background: var(--sk-strong, #cfddec); }
.gsk-back {
  position: absolute;
  left: 0;
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: var(--sk-base, #e5eef9);
}
.gsk-action {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-top: 12rpx;
}
.gsk-tip { flex: 1; height: 56rpx; border-radius: 999rpx; background: var(--sk-soft, #edf3fa); }
.gsk-add { width: 156rpx; height: 64rpx; border-radius: 999rpx; background: var(--brand, #3b82f6); opacity: 0.65; }

/* 蓝色 / 主题汇总卡 */
.gsk-hero {
  position: relative;
  overflow: hidden;
  margin: 24rpx $sp-6 0;
  padding: 28rpx 32rpx 28rpx 40rpx;
  border-radius: var(--radius-card, $radius-card);
  background: var(--hero-bg, linear-gradient(135deg, #7dbeff 0%, #4f9cf9 55%, #3b82f6 100%));
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, none);
  box-sizing: border-box;
}
.gsk-hero .gsk-sk { background: var(--sk-hero-soft, rgba(255, 255, 255, 0.28)); }
.gsk-hero .gsk-sk::after {
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.42) 48%, transparent 100%);
}
.gsk-hero--home {
  margin: 20rpx 0 0;
  padding: 34rpx 30rpx 28rpx;
  min-height: 430rpx;
}
.gsk-hero--summary {
  min-height: 248rpx;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
}
.gsk-hero--account {
  margin: 0;
  padding: 32rpx 30rpx 30rpx;
  min-height: 262rpx;
}
.gsk-hero-top {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}
.gsk-hero-label { width: 132rpx; height: 36rpx; border-radius: 999rpx; background: var(--sk-hero-bar, rgba(255, 255, 255, 0.38)); }
.gsk-hero-label--wide { width: 220rpx; }
.gsk-hero-month { width: 170rpx; height: 32rpx; border-radius: 999rpx; background: var(--sk-hero-soft, rgba(255, 255, 255, 0.28)); }
.gsk-hero-main {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  margin-top: 18rpx;
}
.gsk-hero-left { min-width: 0; flex: 1; display: flex; flex-direction: column; align-items: flex-start; }
.gsk-hero-amount {
  width: 300rpx;
  height: 68rpx;
  border-radius: 16rpx;
  background: var(--sk-hero-strong, rgba(255, 255, 255, 0.8));
}
.gsk-hero-amount--cat { width: 252rpx; }
.gsk-hero-pill {
  width: 286rpx;
  height: 44rpx;
  margin-top: 22rpx;
  border-radius: 999rpx;
  background: var(--sk-hero-bar, rgba(255, 255, 255, 0.38));
}
.gsk-hero > .gsk-hero-amount { margin-top: 24rpx; }
.gsk-hero-sub {
  width: 212rpx;
  height: 24rpx;
  margin-top: 18rpx;
  border-radius: 999rpx;
  background: var(--sk-hero-soft, rgba(255, 255, 255, 0.28));
}
.gsk-dog {
  position: absolute;
  right: 16rpx;
  bottom: 10rpx;
  z-index: 1;
  width: 216rpx;
  height: 216rpx;
  border-radius: 50%;
  background: var(--sk-hero-soft, rgba(255, 255, 255, 0.28));
}
.gsk--accounts .gsk-dog { right: 18rpx; bottom: 14rpx; width: 208rpx; height: 208rpx; }
.gsk-dog--sm { width: 164rpx; height: 164rpx; right: 12rpx; bottom: 14rpx; }
.gsk-hero-stats {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: stretch;
  margin-top: 26rpx;
  padding: 22rpx 4rpx;
  border-radius: 22rpx;
  background: var(--hero-stat-bg, #ffffff);
}
.gsk-hs {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
  min-width: 0;
}
.gsk-hs + .gsk-hs { border-left: 1rpx solid var(--hero-stat-divider, #edf3fb); }
.gsk-hero-stats .gsk-hs-ico { width: 36rpx; height: 36rpx; border-radius: 50%; background: var(--sk-base, #e5eef9); }
.gsk-hero-stats .gsk-hs-label { width: 64rpx; height: 16rpx; border-radius: 6rpx; background: var(--sk-soft, #edf3fa); }
.gsk-hero-stats .gsk-hs-val { width: 96rpx; height: 22rpx; border-radius: 8rpx; background: var(--sk-strong, #cfddec); }

/* 通用卡片 */
.gsk-card {
  background: var(--card, #ffffff);
  border-radius: var(--radius-card, $radius-card);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, none);
  box-sizing: border-box;
}
.gsk-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.gsk-sec-title { width: 164rpx; height: 30rpx; border-radius: 10rpx; background: var(--sk-strong, #cfddec); }
.gsk-sec-more { width: 104rpx; height: 24rpx; border-radius: 8rpx; background: var(--sk-soft, #edf3fa); }
.gsk-line-main { width: 176rpx; height: 24rpx; border-radius: 8rpx; background: var(--sk-strong, #cfddec); }
.gsk-line-sub { width: 124rpx; height: 16rpx; border-radius: 6rpx; background: var(--sk-soft, #edf3fa); }
.gsk-line-amt { width: 104rpx; height: 26rpx; border-radius: 8rpx; background: var(--sk-strong, #cfddec); }
.gsk-ic-round { width: 76rpx; height: 76rpx; border-radius: 50%; background: var(--sk-base, #e5eef9); }
.gsk-rec-mid {
  flex: 1;
  min-width: 0;
  margin-left: 22rpx;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

/* 首页 */
.gsk--home .gsk-body { padding: 0 $sp-6; }
.gsk-quick {
  display: flex;
  flex-wrap: wrap;
  row-gap: 22rpx;
  margin-top: 24rpx;
  padding: 28rpx 12rpx 24rpx;
}
.gsk-quick-item {
  width: 16.666%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  min-width: 0;
}
.gsk-quick-ico { width: 80rpx; height: 80rpx; border-radius: 50%; }
.gsk-quick-name { width: 56rpx; height: 18rpx; border-radius: 6rpx; }
.gsk-quick-amt { width: 64rpx; height: 18rpx; border-radius: 6rpx; background: var(--sk-soft, #edf3fa); }
.gsk-chart { margin-top: 24rpx; padding: 28rpx; }
.gsk-bars {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 180rpx;
  margin-top: 26rpx;
  padding: 0 6rpx;
}
.gsk-bar-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 12rpx;
}
.gsk-bar { width: 22rpx; border-radius: 999rpx; }
.gsk-bar-label { width: 32rpx; height: 14rpx; border-radius: 4rpx; background: var(--sk-soft, #edf3fa); }
.gsk-recent { margin-top: 24rpx; padding: 28rpx; }
.gsk-rec-row {
  display: flex;
  align-items: center;
  padding: 20rpx 0 4rpx;
}
.gsk-rec-row .gsk-line-main,
.gsk-rec-row .gsk-line-sub { width: 196rpx; }
.gsk-rec-row .gsk-line-sub { width: 132rpx; }

/* 记录页月份栏 */
.gsk--records .gsk-body,
.gsk--stats .gsk-body { padding-bottom: 20rpx; }
.gsk-monthbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64rpx;
  margin: 20rpx $sp-6 0;
  padding: 0 8rpx;
  box-sizing: border-box;
}
.gsk-month { width: 168rpx; height: 34rpx; border-radius: 10rpx; background: var(--sk-strong, #cfddec); }
.gsk-month--sm { width: 132rpx; height: 24rpx; border-radius: 8rpx; background: var(--sk-soft, #edf3fa); }
.gsk-seg {
  width: 224rpx;
  height: 54rpx;
  padding: 6rpx;
  border-radius: 999rpx;
  background: var(--seg-bg, #eef4ff);
  display: flex;
  align-items: center;
  box-sizing: border-box;
}
.gsk-seg-on {
  width: 104rpx;
  height: 42rpx;
  border-radius: 999rpx;
  background: var(--card, #ffffff);
  box-shadow: 0 2rpx 6rpx rgba(59, 130, 246, 0.12);
}
.gsk-seg-on--right { margin-left: auto; }
.gsk-arrows { display: flex; gap: 10rpx; }
.gsk-arrow { width: 44rpx; height: 44rpx; border-radius: 50%; }
.gsk-tabs {
  display: flex;
  gap: 14rpx;
  margin: 20rpx $sp-6 0;
}
.gsk-tab { flex: 1; height: 64rpx; border-radius: 999rpx; }
.gsk-tab.is-on { background: var(--brand, #3b82f6); opacity: 0.72; }
.gsk-timeline { margin-top: 20rpx; padding: 0 $sp-6; }
.gsk-timeline--plain { margin-top: 0; }
.gsk-date-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 4rpx 14rpx;
}
.gsk-date { width: 156rpx; height: 24rpx; border-radius: 8rpx; background: var(--sk-strong, #cfddec); }
.gsk-date-sum { width: 104rpx; height: 24rpx; border-radius: 8rpx; background: var(--sk-soft, #edf3fa); }
.gsk-rec-card {
  display: flex;
  align-items: center;
  padding: 28rpx 24rpx;
  margin-bottom: 20rpx;
}

/* 记录页统计卡片 */
.gsk-donut-card { margin: 24rpx $sp-6 0; padding: 28rpx 32rpx; }
.gsk-mini-seg { width: 128rpx; height: 44rpx; border-radius: 999rpx; background: var(--sk-base, #e5eef9); }
.gsk-donut-row {
  display: flex;
  align-items: center;
  gap: 32rpx;
  margin-top: 30rpx;
}
.gsk-donut {
  width: 220rpx;
  height: 220rpx;
  flex: none;
  border-radius: 50%;
  border: 34rpx solid var(--sk-base, #e5eef9);
  background: var(--sk-soft, #edf3fa);
  box-sizing: border-box;
}
.gsk-legend {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.gsk-legend-row { display: flex; align-items: center; gap: 12rpx; }
.gsk-dot { width: 16rpx; height: 16rpx; border-radius: 50%; background: var(--sk-strong, #cfddec); }
.gsk-legend-name { width: 96rpx; height: 20rpx; border-radius: 6rpx; }
.gsk-legend-val { width: 64rpx; height: 20rpx; margin-left: auto; border-radius: 6rpx; background: var(--sk-soft, #edf3fa); }
.gsk-rank-card { margin: 24rpx $sp-6 0; padding: 28rpx 32rpx 14rpx; }
.gsk-rank-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 18rpx 0;
}
.gsk-rank-ico { width: 68rpx; height: 68rpx; border-radius: 20rpx; }
.gsk-rank-mid { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14rpx; }
.gsk-rank-top { display: flex; align-items: center; justify-content: space-between; }
.gsk-rank-track { width: 100%; height: 12rpx; border-radius: 999rpx; background: var(--sk-soft, #edf3fa); overflow: hidden; }
.gsk-rank-fill { height: 100%; border-radius: 999rpx; background: var(--sk-strong, #cfddec); }

/* 账户页 */
.gsk--accounts .gsk-body { padding: 24rpx $sp-6 0; }
.gsk-sec-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 32rpx 4rpx 18rpx;
}
.gsk-acc-card { padding: 2rpx 24rpx; }
.gsk-acc-row {
  display: flex;
  align-items: center;
  padding: 22rpx 0;
  border-bottom: 1rpx solid var(--line-soft, #f2f8ff);
}
.gsk-acc-row:last-child { border-bottom: 0; }

/* 分类明细 */
.gsk--category .gsk-body { padding: 0; }
.gsk-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 34rpx $sp-6 14rpx;
}

/* 底部导航占位 */
.gsk-tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 950;
  pointer-events: none;
}
.gsk-tb {
  position: relative;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  align-items: flex-end;
  padding: 12rpx 16rpx calc(10rpx + env(safe-area-inset-bottom));
  background: var(--tab-bg, #ffffff);
  border-top: 1rpx solid var(--line, #e6f0fc);
  box-shadow: 0 -10rpx 26rpx rgba(59, 130, 246, 0.08);
  box-sizing: border-box;
}
.gsk-tb-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
  padding: 8rpx 0 6rpx;
}
.gsk-tb-spacer { width: 108rpx; flex: none; }
.gsk-tb-ico { width: 42rpx; height: 42rpx; border-radius: 12rpx; background: var(--sk-base, #e5eef9); }
.gsk-tb-ico.is-on { background: var(--brand, #3b82f6); opacity: 0.78; }
.gsk-tb-label { width: 48rpx; height: 16rpx; border-radius: 6rpx; background: var(--sk-base, #e5eef9); }
.gsk-tb-plus {
  position: absolute;
  left: 50%;
  bottom: calc(42rpx + env(safe-area-inset-bottom));
  transform: translateX(-50%);
  width: 92rpx;
  height: 92rpx;
  border-radius: 50%;
  background: var(--brand, #3b82f6);
  box-shadow: 0 10rpx 22rpx rgba(59, 130, 246, 0.32);
  opacity: 0.86;
}
.gsk-plus-bar { position: absolute; background: rgba(255, 255, 255, 0.88); border-radius: 999rpx; }
.gsk-plus-bar-h { left: 26rpx; top: 43rpx; width: 40rpx; height: 6rpx; }
.gsk-plus-bar-v { left: 43rpx; top: 26rpx; width: 6rpx; height: 40rpx; }
</style>