<template>
  <view class="page-wrap">
    <!-- #ifdef H5 -->
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-title" :style="navTitleStyle">我的</view>
      <view class="nav-version">v{{ appVersion }}</view>
    </view>
    <view class="body">
      <view class="card user-card">
        <view class="avatar">
          <text class="avatar-ph">¥</text>
        </view>
        <view class="user-info">
          <view class="user-name">本地账本</view>
          <view class="user-sub">本地模式 · 数据仅保存在这台设备，不上云</view>
        </view>
      </view>

      <view class="card stat-card">
        <view class="stat-cell">
          <view class="stat-num amount">{{ expenseCount }}</view>
          <view class="stat-label">支出笔数</view>
        </view>
        <view class="stat-cell">
          <view class="stat-num amount">{{ incomeCount }}</view>
          <view class="stat-label">收入笔数</view>
        </view>
        <view class="stat-cell">
          <view class="stat-num amount">{{ targetCount }}</view>
          <view class="stat-label">目标数</view>
        </view>
      </view>

      <view class="card menu-card">
        <view class="menu-item" @tap="openTaxonomy">
          <text class="menu-icon">🗂️</text>
          <text class="menu-name">分类与账户管理</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <view class="card note-card">
        <view class="note-title">说明</view>
        <view class="note-text">· H5 版本无需登录，所有记账数据存储在本机浏览器。</view>
        <view class="note-text">· 清除浏览器站点数据后，本地账本会被一并清除。</view>
        <view class="note-text">· 云端同步、微信登录、截图识别等能力以微信小程序版为准。</view>
      </view>
    </view>
    <!-- #endif -->

    <!-- #ifdef MP-WEIXIN -->
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-title" :style="navTitleStyle">我的</view>
    </view>

    <view class="body">
      <!-- 未登录 -->
      <view v-if="!store.logged" class="guest">
        <view class="guest-logo">¥</view>
        <view class="guest-name">来上亿笔</view>
        <view class="guest-desc">记好每一笔，奔向一个亿</view>
        <button class="wx-login-btn" @tap="openLogin">
          <text class="wx-icon">微</text> 微信登录
        </button>
        <view class="mock-tip">当前为模拟数据，登录后同步你的专属账本</view>
        <view class="quote-card">
          <view class="quote-mark">"</view>
          <view class="quote-text">{{ quote }}</view>
        </view>
      </view>

      <!-- 已登录 -->
      <view v-else>
        <view class="card user-card" @tap="openProfile">
          <view class="avatar">
            <image v-if="user.avatarUrl" :src="user.avatarUrl" class="avatar-img" mode="aspectFill" />
            <text v-else class="avatar-ph">{{ (user.nickname || '用').slice(0, 1) }}</text>
          </view>
          <view class="user-info">
            <view class="user-name-row">
              <text class="user-name">{{ user.nickname || '微信用户' }}</text>
              <text v-if="user.phone" class="user-phone">{{ maskPhone(user.phone) }}</text>
            </view>
            <view class="user-sub">点击可编辑个人资料</view>
          </view>
          <view class="user-arrow">›</view>
        </view>

        <!-- 数据概览 -->
        <view class="card stat-card">
          <view class="stat-cell">
            <view class="stat-num amount">{{ store.expenses.length }}</view>
            <view class="stat-label">支出笔数</view>
          </view>
          <view class="stat-cell">
            <view class="stat-num amount">{{ store.incomes.length }}</view>
            <view class="stat-label">收入笔数</view>
          </view>
          <view class="stat-cell">
            <view class="stat-num amount">{{ store.wishes.length }}</view>
            <view class="stat-label">目标数</view>
          </view>
        </view>

        <!-- 功能 -->
        <view class="card menu-card">
          <view class="menu-item" @tap="openTaxonomy">
            <text class="menu-icon">🗂️</text>
            <text class="menu-name">分类与账户管理</text>
            <text class="menu-arrow">›</text>
          </view>
          <view class="menu-item" @tap="loadAllData">
            <text class="menu-icon">🔄</text>
            <text class="menu-name">同步云端数据</text>
            <text class="menu-arrow">›</text>
          </view>
          <view class="menu-item" @tap="openProfile">
            <text class="menu-icon">📱</text>
            <text class="menu-name">{{ user.phone ? '修改手机号' : '绑定手机号' }}</text>
            <text class="menu-state">{{ user.phone ? '已绑定' : '未绑定' }}</text>
            <text class="menu-arrow">›</text>
          </view>
        </view>

        <view class="quote-card">
          <view class="quote-mark">"</view>
          <view class="quote-text">{{ quote }}</view>
        </view>

        <view class="logout-btn" @tap="onLogout">退出登录</view>
        <view class="logout-tip">退出后保留本地缓存，下次登录自动同步</view>
      </view>
    </view>

    <!-- 登录弹窗 -->
    <view v-if="loginShow" class="mask" @tap="closeLogin" @touchmove.stop.prevent="noop">
      <view class="login-card" @tap.stop="noop" @touchmove.stop.prevent="noop">
        <view class="lc-title">微信登录</view>
        <view class="lc-tip">请先选择头像并确认昵称</view>

        <button class="avatar-pick" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
          <image v-if="avatarUrl" :src="avatarUrl" class="avatar-pick-img" mode="aspectFill" />
          <view v-else class="avatar-pick-ph">
            <text class="camera">📷</text>
            <text class="ap-text">点击选择头像</text>
          </view>
        </button>

        <view class="nick-row">
          <text class="nick-label">昵称</text>
          <input
            type="nickname"
            class="nick-input"
            v-model="nickname"
            placeholder="点击获取微信昵称"
            @blur="onNickBlur"
          />
        </view>

        <view class="lc-btns">
          <view class="lc-btn cancel" @tap="closeLogin">取消</view>
          <button class="lc-btn ok" @tap="doLogin">登录</button>
        </view>
      </view>
    </view>

    <!-- 资料编辑弹窗 -->
    <view v-if="profileShow" class="mask" @tap="profileShow = false" @touchmove.stop.prevent="noop">
      <view class="login-card" @tap.stop="noop" @touchmove.stop.prevent="noop">
        <view class="lc-title">编辑资料</view>

        <button class="avatar-pick" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
          <image v-if="avatarUrl" :src="avatarUrl" class="avatar-pick-img" mode="aspectFill" />
          <view v-else class="avatar-pick-ph">
            <text class="camera">📷</text>
            <text class="ap-text">更换头像</text>
          </view>
        </button>

        <view class="nick-row">
          <text class="nick-label">昵称</text>
          <input class="nick-input" v-model="nickname" placeholder="输入昵称" />
        </view>

        <view class="nick-row">
          <text class="nick-label">手机号</text>
          <input class="nick-input" type="number" maxlength="11" v-model="phoneInput" placeholder="手动输入 11 位手机号" />
        </view>

        <view class="lc-btns">
          <view class="lc-btn cancel" @tap="profileShow = false">取消</view>
          <view class="lc-btn ok" @tap="saveProfile">保存</view>
        </view>
      </view>
    </view>
    <!-- #endif -->
  </view>
</template>

<script>
// #ifdef H5
import { store, loadAll } from '@/h5/store.h5.js'
import { getNav } from '@/shared/nav.js'

export default {
  data() {
    return {
      store,
      statusBarStyle: '',
      navTitleStyle: '',
      appVersion: __APP_VERSION__
    }
  },
  computed: {
    expenseCount() { return this.store.expenses.length },
    incomeCount() { return this.store.incomes.length },
    targetCount() { return this.store.wishes.length }
  },
  onLoad() {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navTitleStyle = 'height:' + nav.navBar + 'px'
    loadAll()
  },
  methods: {
    openTaxonomy() {
      uni.navigateTo({ url: '/pages/settings/taxonomy/index' })
    }
  }
}
// #endif

// #ifdef MP-WEIXIN
import { store, loadAll, loginWith, logout, refreshUser } from '@/mp/store.mp.js'
import { userApi } from '@/mp/api/index.mp.js'
import { getNav } from '@/shared/nav.js'

const QUOTES = [
  '你不理财，财不理你；记账，是理财的第一步。',
  '复利是世界第八大奇迹，懂它的人赚它，不懂的人付它。',
  '别人恐惧时贪婪，别人贪婪时恐惧。',
  '你永远赚不到认知以外的钱，先把账记明白。',
  '省下的就是赚到的，小钱也能滚成一个亿。',
  '现金流是血液，记账就是给财务做体检。',
  '长期主义不是坚持重复，而是持续做正确的小事。',
  '别让今天的冲动消费，偷走明天的财务自由。'
]

export default {
  data() {
    return {
      store,
      statusBarStyle: '',
      navTitleStyle: '',
      quote: QUOTES[new Date().getDate() % QUOTES.length],
      loginShow: false,
      profileShow: false,
      avatarUrl: '',
      nickname: '',
      phoneInput: '',
      loginAttempts: 0
    }
  },
  computed: {
    user() {
      return this.store.user || {}
    }
  },
  onLoad() {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navTitleStyle = 'height:' + nav.navBar + 'px'
    loadAll()
  },
  onShow() {
    if (this.store.logged) refreshUser()
  },
  methods: {
    noop() {},
    openTaxonomy() {
      uni.navigateTo({ url: '/pages/settings/taxonomy/index' })
    },
    maskPhone(p) {
      return p ? p.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') : ''
    },
    openLogin() {
      this.avatarUrl = ''
      this.nickname = ''
      this.loginAttempts = 0
      this.loginShow = true
    },
    closeLogin() {
      this.loginShow = false
    },
    onChooseAvatar(e) {
      this.avatarUrl = e.detail.avatarUrl || ''
    },
    onNickBlur(e) {
      if (e.detail.value) this.nickname = e.detail.value
    },
    async doLogin() {
      // 校验头像/昵称；2 次未获取则跳过直接登录
      if (!this.avatarUrl || !this.nickname.trim()) {
        this.loginAttempts++
        if (this.loginAttempts < 2) {
          return uni.showToast({ icon: 'none', title: '请先点击选择头像并确认昵称' })
        }
      }
      uni.showLoading({ title: '登录中…', mask: true })
      try {
        // 1. 调用云函数 login 获取 openid（云函数自动种测试数据）
        const loginRes = await userApi.login()
        const openid = loginRes.openid
        // 2. 保存头像昵称（没获取到则用默认）
        const profile = {
          nickname: this.nickname.trim() || '微信用户',
          avatarUrl: this.avatarUrl || ''
        }
        try {
          await userApi.register(profile)
        } catch (e) {}
        // 3. 写入本地并拉取云端
        await loginWith({ openid, ...profile })
        uni.hideLoading()
        this.loginShow = false
        uni.showToast({ icon: 'success', title: '登录成功' })
        // 延迟由首页/记录页拉取
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '登录失败，请重试' })
      }
    },
    openProfile() {
      if (!this.store.logged) return
      this.avatarUrl = this.user.avatarUrl || ''
      this.nickname = this.user.nickname || ''
      this.phoneInput = this.user.phone || ''
      this.profileShow = true
    },
    async saveProfile() {
      const profile = {
        nickname: this.nickname.trim() || '微信用户',
        avatarUrl: this.avatarUrl || this.user.avatarUrl || ''
      }
      try {
        await userApi.register(profile)
        // 手机号
        if (this.phoneInput) {
          if (!/^1\d{10}$/.test(this.phoneInput)) {
            return uni.showToast({ icon: 'none', title: '请输入正确的 11 位手机号' })
          }
          await userApi.bindPhone(this.phoneInput)
        }
        await refreshUser()
        // 同步本地用户对象
        const u = { ...this.store.user, ...profile }
        if (this.phoneInput) u.phone = this.phoneInput
        uni.setStorageSync('account_user', u)
        this.store.user = u
        this.profileShow = false
        uni.showToast({ icon: 'success', title: '已保存' })
        loadAll(true)
      } catch (e) {
        uni.showToast({ icon: 'none', title: e.message || '保存失败' })
      }
    },
    async loadAllData() {
      uni.showLoading({ title: '同步中…', mask: true })
      await loadAll(true)
      await refreshUser()
      uni.hideLoading()
      uni.showToast({ icon: 'success', title: '同步完成' })
    },
    onLogout() {
      uni.showModal({
        title: '退出登录',
        content: '退出后保留本地缓存，确定退出？',
        success: (r) => {
          if (r.confirm) {
            logout()
            uni.showToast({ icon: 'none', title: '已退出' })
          }
        }
      })
    }
  }
}
// #endif
</script>

<style lang="scss" scoped>
.top {
  background: $card;
  margin: $sp-5 $sp-6 0;
  padding: $sp-6;
  border-radius: $radius-card;
}
.nav-title {
  color: $text-main;
  font-size: $fs-nav;
  font-weight: 700;
  display: flex;
  align-items: center;
}
.nav-version {
  font-size: $fs-caption;
  color: $text-muted;
  margin-top: 6rpx;
}
.body { padding: $sp-5 $sp-6; }

/* 未登录 */
.guest {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 80rpx;
}
.guest-logo {
  width: $avatar-lg;
  height: $avatar-lg;
  border-radius: 36rpx;
  background: linear-gradient(135deg, #10b981, #0b8a68);
  color: #fff;
  font-size: 80rpx;
  font-weight: 800;
  text-align: center;
  line-height: $avatar-lg;
  box-shadow: 0 16rpx 40rpx rgba(16, 185, 129, 0.35);
}
.guest-name {
  font-size: $fs-nav;
  font-weight: 700;
  color: #1f2937;
  margin-top: $sp-6;
}
.guest-desc {
  font-size: $fs-sub;
  color: $text-muted;
  margin-top: 10rpx;
}
.wx-login-btn {
  margin-top: 60rpx;
  width: 80%;
  background: #07c160;
  color: #fff;
  border-radius: $radius-pill;
  font-size: $fs-title;
  font-weight: 600;
  padding: $sp-5 0;
  display: flex;
  align-items: center;
  justify-content: center;
  &::after { border: none; }
}
.wx-icon {
  display: inline-block;
  width: 44rpx;
  height: 44rpx;
  line-height: 44rpx;
  text-align: center;
  border-radius: 50%;
  background: #fff;
  color: #07c160;
  font-weight: 700;
  margin-right: $sp-3;
}
.mock-tip {
  margin-top: $sp-6;
  font-size: $fs-sub;
  color: #f59e0b;
  background: #fef3c7;
  padding: 10rpx $sp-6;
  border-radius: $radius-pill;
}

/* 语录 */
.quote-card {
  margin-top: 50rpx;
  width: 100%;
  background: linear-gradient(135deg, #f0fdf6, #ecfdf5);
  border-radius: $radius-card;
  padding: $pad-card-lg;
  position: relative;
}
.quote-mark {
  font-size: 60rpx;
  color: #a7f3d0;
  font-weight: 800;
  line-height: 1;
}
.quote-text {
  font-size: $fs-sub;
  color: #047857;
  line-height: 1.7;
  margin-top: $sp-1;
}

/* 已登录 */
.user-card {
  display: flex;
  align-items: center;
  padding: $pad-card-lg $sp-6;
}
.avatar {
  width: $avatar-md;
  height: $avatar-md;
  border-radius: 50%;
  background: #d1fae5;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.avatar-img { width: 100%; height: 100%; }
.avatar-ph {
  font-size: $fs-card-amount;
  font-weight: 700;
  color: #0b8a68;
}
.user-info { flex: 1; margin-left: $sp-5; min-width: 0; }
.user-name-row { display: flex; align-items: center; flex-wrap: wrap; }
.user-name { font-size: $fs-title; font-weight: 700; color: $text-main; }
.user-phone {
  font-size: $fs-caption;
  color: #0b8a68;
  background: #d1fae5;
  border-radius: $radius-pill;
  padding: 2rpx $sp-3;
  margin-left: 14rpx;
}
.user-sub { font-size: $fs-caption; color: $text-muted; margin-top: $sp-1; }
.user-arrow { font-size: $fs-card-amount; color: #cbd5e1; }
.stat-card {
  margin-top: $sp-4;
  display: flex;
  padding: 30rpx 0;
}
.stat-cell {
  flex: 1;
  text-align: center;
  border-right: 1rpx solid $line;
  &:last-child { border-right: none; }
}
.stat-num { font-size: $fs-stat; font-weight: 800; color: $brand; }
.stat-label { font-size: $fs-caption; color: $text-muted; margin-top: $sp-1; }
.menu-card { margin-top: $sp-4; padding: 0 $sp-6; }
.menu-item {
  display: flex;
  align-items: center;
  padding: 30rpx 0;
  border-bottom: 1rpx solid $line-soft;
  &:last-child { border-bottom: none; }
}
.menu-icon { font-size: 34rpx; margin-right: $sp-4; }
.menu-name { flex: 1; font-size: $fs-body; color: $text-main; }
.menu-state { font-size: $fs-caption; color: $text-muted; margin-right: $sp-2; }
.menu-arrow { font-size: $fs-nav; color: #cbd5e1; }
.logout-btn {
  margin-top: 40rpx;
  text-align: center;
  background: #fff;
  color: #fa5151;
  font-size: $fs-action;
  font-weight: 600;
  padding: $sp-6 0;
  border-radius: $radius-card;
}
.logout-tip {
  text-align: center;
  font-size: $fs-caption;
  color: #c2c8d0;
  margin-top: 18rpx;
}

.note-card { margin-top: $sp-4; padding: $pad-card; }
.note-title { font-size: $fs-body; font-weight: 700; color: $text-main; margin-bottom: $sp-3; }
.note-text { font-size: $fs-sub; color: $text-sub; line-height: 1.8; }

/* 弹窗 */
.mask {
  position: fixed;
  left: 0; top: 0; right: 0; bottom: 0;
  background: rgba(15, 23, 42, 0.55);
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 56rpx;
}
.login-card {
  width: 100%;
  background: #fff;
  border-radius: 28rpx;
  padding: 40rpx 36rpx;
}
.lc-title { font-size: $fs-title; font-weight: 700; text-align: center; color: $text-main; }
.lc-tip { font-size: $fs-sub; color: $text-muted; text-align: center; margin-top: $sp-2; }
.avatar-pick {
  width: $avatar-lg;
  height: $avatar-lg;
  padding: 0;
  margin: 36rpx auto 0;
  border-radius: 50%;
  overflow: hidden;
  background: $line;
  line-height: normal;
  &::after { border: none; }
}
.avatar-pick-img { width: $avatar-lg; height: $avatar-lg; }
.avatar-pick-ph {
  width: $avatar-lg;
  height: $avatar-lg;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.camera { font-size: $fs-nav; }
.ap-text { font-size: $fs-caption; color: $text-muted; margin-top: 6rpx; }
.nick-row {
  display: flex;
  align-items: center;
  background: $line-soft;
  border-radius: $radius-chip;
  padding: 0 $sp-5;
  margin-top: $sp-6;
  height: $btn-h-lg;
}
.nick-label { font-size: $fs-body; color: $text-sub; width: 110rpx; flex-shrink: 0; }
.nick-input { flex: 1; height: $btn-h-lg; line-height: $btn-h-lg; font-size: $fs-body; color: $text-main; }
.lc-btns { display: flex; gap: $sp-4; margin-top: 40rpx; }
.lc-btn {
  flex: 1;
  text-align: center;
  padding: $sp-5 0;
  border-radius: $radius-pill;
  font-size: $fs-action;
  font-weight: 600;
  &.cancel { background: $line; color: $text-sub; }
  &.ok { background: #07c160; color: #fff; }
}
button.lc-btn { line-height: normal; }
</style>
