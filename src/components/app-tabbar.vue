<template>
  <view class="tb-wrap" :class="'theme-' + theme">
    <!-- 顶部弧线过渡：由主题决定白色 / 奶油色包边 -->
    <image class="tb-arc" :src="arcSrc" mode="scaleToFill" />
    <view class="tb">
      <view
        v-for="t in leftTabs"
        :key="t.key"
        class="tb-item"
        :class="{ on: active === t.key }"
        @tap="go(t)"
      >
        <view class="tb-ico">
          <!-- #ifdef H5 -->
          <!-- 首页 -->
          <svg v-if="t.key === 'home'" class="tb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5.2 9.5V20h13.6V9.5" />
            <path d="M9.6 20v-5.4h4.8V20" />
          </svg>
          <!-- 记录 -->
          <svg v-else class="tb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4.5" y="3" width="15" height="18" rx="3.5" />
            <path d="M8.5 8.2h7M8.5 12h7M8.5 15.8h4.4" />
          </svg>
          <!-- #endif -->
          <!-- #ifndef H5 -->
          <image class="tb-img" :src="mpIcon(t)" mode="aspectFit" />
          <!-- #endif -->
        </view>
        <view class="tb-label">{{ t.name }}</view>
      </view>

      <!-- 中间 ＋ 占位，实际按钮绝对定位在弧线之上 -->
      <view class="tb-plus-cell"></view>

      <view
        v-for="t in rightTabs"
        :key="t.key"
        class="tb-item"
        :class="{ on: active === t.key }"
        @tap="go(t)"
      >
        <view class="tb-ico">
          <!-- #ifdef H5 -->
          <!-- 账户 -->
          <svg v-if="t.key === 'accounts'" class="tb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="6" width="18" height="13" rx="3" />
            <path d="M3 10.5h18" />
            <path d="M16.2 14.8h1.6" />
          </svg>
          <!-- 我的 -->
          <svg v-else class="tb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="8" r="3.8" />
            <path d="M4.8 20c1.2-3.4 3.9-5.3 7.2-5.3s6 1.9 7.2 5.3" />
          </svg>
          <!-- #endif -->
          <!-- #ifndef H5 -->
          <image class="tb-img" :src="mpIcon(t)" mode="aspectFit" />
          <!-- #endif -->
        </view>
        <view class="tb-label">{{ t.name }}</view>
      </view>
    </view>

    <!-- 中间 ＋：绑定记一笔（压在弧线与导航栏之上） -->
    <view class="tb-plus" @tap.stop="openPlus">
      <view class="tb-plus-bar tb-plus-bar-h"></view>
      <view class="tb-plus-bar tb-plus-bar-v"></view>
    </view>

    <!-- 记一笔弹窗 -->
    <record-dialog
      :show="recordShow"
      :wish-list="store.wishes"
      @close="recordShow = false"
      @saved="onSaved"
    />
  </view>
</template>

<script>
// 双端自绘底部导航 + 中间＋记一笔（跟随双主题）；H5 用内联 SVG，小程序用静态图标资源。
// #ifdef H5
import { store } from '@/shared/state.js'
import { loadAll } from '@/h5/store.h5.js'
// #endif
// #ifdef MP
import { store, loadAll, requireLogin } from '@/mp/store.mp.js'
// #endif
import { themeState } from '@/shared/theme.js'
import RecordDialog from '@/components/record-dialog.vue'

const ROUTES = {
  home: '/pages/dashboard/index',
  records: '/pages/records/index',
  accounts: '/pages/accounts/index',
  mine: '/pages/mine/index'
}
const ICON_BASE = {
  home: 'home',
  records: 'record',
  accounts: 'account',
  mine: 'mine'
}

export default {
  name: 'AppTabbar',
  components: { RecordDialog },
  props: {
    active: { type: String, default: 'home' }
  },
  data() {
    return {
      store,
      recordShow: false,
      leftTabs: [
        { key: 'home', name: '首页' },
        { key: 'records', name: '记录' }
      ],
      rightTabs: [
        { key: 'accounts', name: '账户' },
        { key: 'mine', name: '我的' }
      ]
    }
  },
  computed: {
    theme() { return themeState.current },
    arcSrc() {
      return `/static/tab/nav-arc-${this.theme === 'b' ? 'b' : 'a'}.png`
    }
  },
  methods: {
    mpIcon(t) {
      const base = ICON_BASE[t.key] || 'home'
      const on = this.active === t.key
      if (this.theme === 'b') return `/static/tab/${base}${on ? '-dark' : '-brown'}.png`
      return `/static/tab/${base}${on ? '-white' : ''}.png`
    },
    go(t) {
      if (t.key === this.active) return
      uni.switchTab({ url: ROUTES[t.key] })
    },
    openPlus() {
      // #ifdef MP
      if (!requireLogin()) return
      // #endif
      this.recordShow = true
    },
    onSaved() {
      this.recordShow = false
      loadAll(true)
    }
  }
}
</script>

<style lang="scss" scoped>
.tb-wrap {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 900;
  pointer-events: none;
}
/* 顶部弧线：与导航栏顶边齐平，高度 42rpx，底部 10rpx 压住直边线 */
.tb-arc {
  position: absolute;
  left: 50%;
  top: -46rpx;
  transform: translateX(-50%);
  width: 260rpx;
  height: 56rpx;
  display: block;
  z-index: 2;
  pointer-events: none;
}
.tb {
  pointer-events: auto;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  align-items: flex-end;
  background: var(--tab-bg, #ffffff);
  border-top: 1rpx solid var(--line, #e6f0fc);
  box-shadow: 0 -10rpx 26rpx rgba(59, 130, 246, 0.1);
  padding: 12rpx 16rpx calc(10rpx + env(safe-area-inset-bottom));
}
.tb-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  padding: 8rpx 0 6rpx;
  color: var(--text-muted, #94a3b8);
  transition: color 0.2s ease;
}
.tb-ico {
  width: 88rpx;
  height: 56rpx;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}
.tb-svg {
  width: 42rpx;
  height: 42rpx;
  display: block;
}
.tb-img {
  width: 42rpx;
  height: 42rpx;
  display: block;
}
.tb-label {
  font-size: 24rpx;
  font-weight: 600;
  line-height: 1.2;
}

/* 中间 ＋ 按钮：固定在导航栏顶边下方 22rpx，距离弧线顶部留约 18rpx */
.tb-plus-cell {
  flex: none;
  width: 108rpx;
}
.tb-plus {
  position: absolute;
  left: 50%;
  top: -24rpx;
  transform: translateX(-50%);
  z-index: 3;
  pointer-events: auto;
  width: 92rpx;
  height: 92rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--brand, #3b82f6);
  color: #ffffff;
  box-shadow: 0 10rpx 22rpx rgba(59, 130, 246, 0.35);
  transition: transform 0.15s ease;
  &:active {
    transform: translateX(-50%) scale(0.94);
  }
}
.tb-plus-bar {
  position: absolute;
  background: currentColor;
  border-radius: 999rpx;
}
.tb-plus-bar-h {
  left: 26rpx;
  top: 43rpx;
  width: 40rpx;
  height: 6rpx;
}
.tb-plus-bar-v {
  left: 43rpx;
  top: 26rpx;
  width: 6rpx;
  height: 40rpx;
}

/* A · 晴空蓝：选中项蓝色胶囊底 + 白图标 + 蓝字 */
.theme-a .tb-item.on {
  color: var(--brand-text, #3b82f6);
}
.theme-a .tb-item.on .tb-ico {
  background: var(--brand, #3b82f6);
  color: #ffffff;
  box-shadow: 0 8rpx 18rpx rgba(59, 130, 246, 0.3);
}
.theme-a .tb-item.on .tb-label {
  color: var(--brand-text, #3b82f6);
  font-weight: 800;
}

/* B · 奶油黄：奶白底 + 顶部黑描边 + 硬阴影；选中项黄色贴纸方块；＋ 黄色贴纸圆钮 */
.theme-b .tb {
  background: #fffdf6;
  border-top: 1rpx solid #d8b98d;
  box-shadow: 0 -6rpx 16rpx rgba(190, 145, 70, 0.12);
}
.theme-b .tb-item {
  color: #a3937e;
}
.theme-b .tb-ico {
  border-radius: 20rpx;
  border: 3rpx solid transparent;
  box-sizing: border-box;
}
.theme-b .tb-item.on {
  color: #2b2b2b;
}
.theme-b .tb-item.on .tb-ico {
  background: #ffc83d;
  color: #2b2b2b;
  border: none;
  box-shadow: none;
}
.theme-b .tb-item.on .tb-label {
  color: #2b2b2b;
  font-weight: 800;
}
.theme-b .tb-plus {
  background: #ffc83d;
  color: #2b2b2b;
  border: none;
  box-shadow: 0 10rpx 22rpx rgba(245, 185, 40, 0.35);
}
</style>