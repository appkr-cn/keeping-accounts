<template>
  <view class="page-wrap" :class="theme ? 'theme-' + theme : ''">
    <!-- #ifdef H5 -->
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-row" :style="navTitleStyle">
        <view class="nav-title">我的</view>
      </view>
    </view>
    <view class="body">
      <!-- 登录占位（后期小程序登录） -->
      <view class="card login-h5">
        <view class="lh-avatar">
          <svg class="lh-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="8.5" r="4" />
            <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
          </svg>
        </view>
        <view class="lh-info">
          <view class="lh-name">未登录</view>
          <view class="lh-desc">登录功能将在小程序版上线，当前网页版免登录使用</view>
        </view>
        <view class="lh-btn" @tap="onLoginTap">登录</view>
      </view>

      <view class="card stat-card">
        <view class="stat-cell">
          <view class="stat-ico">
            <svg class="stat-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
              <path d="M8 3.2v3.6M16 3.2v3.6M3.5 10h17" />
            </svg>
          </view>
          <view class="stat-info">
            <view class="stat-label">记账天数</view>
            <view class="stat-num-row">
              <text class="stat-num amount">{{ recordDays }}</text>
              <text class="stat-unit">天</text>
            </view>
          </view>
        </view>
        <view class="stat-cell">
          <view class="stat-ico">
            <svg class="stat-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="5" y="3.5" width="14" height="17" rx="3" />
              <path d="M9 8.5h6M9 12.5h6M9 16.5h3.6" />
            </svg>
          </view>
          <view class="stat-info">
            <view class="stat-label">记账笔数</view>
            <view class="stat-num-row">
              <text class="stat-num amount">{{ recordCount }}</text>
              <text class="stat-unit">笔</text>
            </view>
          </view>
        </view>
      </view>

      <view class="write-banner">
        <view class="wb-left">
          <view class="wb-title">来上亿笔</view>
          <view class="wb-sub">记好每一笔，奔向一个亿</view>
          <view class="wb-line"></view>
        </view>
        <image class="wb-mascot" src="/static/mascot-dog.png" mode="aspectFit" />
      </view>

      <view class="card menu-card">
        <view class="menu-item" @tap="openTaxonomy">
          <text class="menu-icon">🗂️</text>
          <text class="menu-name">分类与字典管理</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item style-item">
          <text class="menu-icon">🎨</text>
          <text class="menu-name">界面风格</text>
          <view class="seg">
            <view class="seg-btn" :class="{ on: theme === 'a' }" @tap.stop="selectTheme('a')">
              <text class="seg-emoji">☁️</text>晴空蓝
            </view>
            <view class="seg-btn" :class="{ on: theme === 'b' }" @tap.stop="selectTheme('b')">
              <text class="seg-emoji">🎨</text>奶油黄
            </view>
          </view>
        </view>
      </view>

      <view class="card data-card">
        <view class="data-head">
          <view>
            <view class="data-title">数据管理</view>
          </view>
          <view v-if="sampleCount > 0" class="data-badge">含示例 {{ sampleCount }} 条</view>
        </view>
        <view class="data-grid">
          <view class="data-btn" @tap="onBackup">
            <text class="db-ico">📤</text>
            <text class="db-name">备份账单</text>
            <text class="db-tip">导出 JSON 文件</text>
          </view>
          <view class="data-btn" @tap="onImport">
            <text class="db-ico">📥</text>
            <text class="db-name">导入账单</text>
            <text class="db-tip">从 JSON 恢复</text>
          </view>
          <view class="data-btn" :class="{ disabled: hasAny }" @tap="onLoadSample">
            <text class="db-ico">🧪</text>
            <text class="db-name">载入示例</text>
            <text class="db-tip">{{ hasAny ? '已有数据时不可用' : '仅空账本可用' }}</text>
          </view>
          <view class="data-btn" :class="{ disabled: sampleCount === 0 }" @tap="onClearSample">
            <text class="db-ico">🧹</text>
            <text class="db-name">清空示例</text>
            <text class="db-tip">只删示例数据</text>
          </view>
        </view>
        <view class="data-danger" :class="{ disabled: !hasAny }" @tap="onClearAll">
          <text class="dd-ico">🗑️</text>
          <text class="dd-name">清空全部</text>
          <text class="dd-tip">删除全部账单并重置字典</text>
        </view>
      </view>

    </view>
    <view class="ver-foot">v{{ appVersion }}</view>
    <app-tabbar active="mine" />
    <!-- #endif -->

    <!-- #ifdef MP -->
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-title" :style="navTitleStyle">我的</view>
    </view>

    <view class="body">
      <!-- 未登录 -->
      <view v-if="!store.logged" class="guest">
        <button class="wx-login-btn" :class="{ 'dy-login-btn': isDouyin }" @tap="openLogin">
          <text v-if="isDouyin" class="dy-logo">抖</text>
          <text>{{ isDouyin ? '抖音一键登录' : platformName + '登录' }}</text>
        </button>
        <view class="mock-tip">当前为示例数据，登录后同步你的专属账本</view>
      </view>

      <!-- 已登录 -->
      <view v-else class="card user-card" @tap="openProfile">
        <view class="avatar">
          <image v-if="user.avatarUrl" :src="user.avatarUrl" class="avatar-img" mode="aspectFill" />
          <text v-else class="avatar-ph">{{ (user.nickname || '用').slice(0, 1) }}</text>
        </view>
        <view class="user-info">
          <view class="user-name-row">
            <text class="user-name">{{ user.nickname || (platformName + '用户') }}</text>
            <text v-if="user.phone" class="user-phone">{{ maskPhone(user.phone) }}</text>
          </view>
          <view class="user-sub">点击可编辑个人资料</view>
        </view>
        <view class="user-arrow">›</view>
      </view>

      <!-- 统计 -->
      <view class="card stat-card">
        <view class="stat-cell">
          <view class="stat-ico">
            <text class="stat-emoji">📅</text>
          </view>
          <view class="stat-info">
            <view class="stat-label">记账天数</view>
            <view class="stat-num-row">
              <text class="stat-num amount">{{ recordDays }}</text>
              <text class="stat-unit">天</text>
            </view>
          </view>
        </view>
        <view class="stat-cell">
          <view class="stat-ico">
            <text class="stat-emoji">📋</text>
          </view>
          <view class="stat-info">
            <view class="stat-label">记账笔数</view>
            <view class="stat-num-row">
              <text class="stat-num amount">{{ recordCount }}</text>
              <text class="stat-unit">笔</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 留一笔横幅 -->
      <view class="write-banner">
        <view class="wb-left">
          <view class="wb-title">来上亿笔</view>
          <view class="wb-sub">记好每一笔，奔向一个亿</view>
          <view class="wb-line"></view>
        </view>
        <image class="wb-mascot" src="/static/mascot-dog.png" mode="aspectFit" />
      </view>

      <!-- 功能 -->
      <view class="card menu-card">
        <view class="menu-item" @tap="openTaxonomy">
          <text class="menu-icon">🗂️</text>
          <text class="menu-name">分类与字典管理</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item style-item">
          <text class="menu-icon">🎨</text>
          <text class="menu-name">界面风格</text>
          <view class="seg">
            <view class="seg-btn" :class="{ on: theme === 'a' }" @tap.stop="selectTheme('a')">
              <text class="seg-emoji">☁️</text>晴空蓝
            </view>
            <view class="seg-btn" :class="{ on: theme === 'b' }" @tap.stop="selectTheme('b')">
              <text class="seg-emoji">🎨</text>奶油黄
            </view>
          </view>
        </view>
        <view v-if="store.logged" class="menu-item" @tap="loadAllData">
          <text class="menu-icon">🔄</text>
          <text class="menu-name">同步云端数据</text>
          <text class="menu-arrow">›</text>
        </view>
        <view v-if="store.logged" class="menu-item" @tap="openProfile">
          <text class="menu-icon">📱</text>
          <text class="menu-name">{{ user.phone ? '修改手机号' : '绑定手机号' }}</text>
          <text class="menu-state">{{ user.phone ? '已绑定' : '未绑定' }}</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <!-- 数据管理 -->
      <view class="card data-card">
        <view class="data-head">
          <view>
            <view class="data-title">数据管理</view>
          </view>
          <view v-if="sampleCount > 0" class="data-badge">含示例 {{ sampleCount }} 条</view>
        </view>
        <view class="data-grid">
          <view class="data-btn" @tap="onBackup">
            <text class="db-ico">📤</text>
            <text class="db-name">备份账单</text>
            <text class="db-tip">导出 JSON 文件</text>
          </view>
          <view class="data-btn" @tap="onImport">
            <text class="db-ico">📥</text>
            <text class="db-name">导入账单</text>
            <text class="db-tip">从 JSON 恢复</text>
          </view>
          <view class="data-btn" :class="{ disabled: hasAny }" @tap="onLoadSample">
            <text class="db-ico">🧪</text>
            <text class="db-name">载入示例</text>
            <text class="db-tip">{{ hasAny ? '已有数据时不可用' : '仅空账本可用' }}</text>
          </view>
          <view class="data-btn" :class="{ disabled: sampleCount === 0 }" @tap="onClearSample">
            <text class="db-ico">🧹</text>
            <text class="db-name">清空示例</text>
            <text class="db-tip">只删示例数据</text>
          </view>
        </view>
        <view class="data-danger" :class="{ disabled: !hasAny }" @tap="onClearAll">
          <text class="dd-ico">🗑️</text>
          <text class="dd-name">清空全部</text>
          <text class="dd-tip">删除全部账单并重置字典</text>
        </view>
      </view>

      <!-- 已登录底部 -->
      <view v-if="store.logged">
        <view class="logout-btn" @tap="onLogout">退出登录</view>
        <view class="logout-tip">退出后保留本地缓存，下次登录自动同步</view>
      </view>
    </view>
    <view class="ver-foot">v{{ appVersion }}</view>

    <!-- 登录弹窗（微信端头像/昵称补充流程） -->
    <view v-if="loginShow && !isDouyin" class="mask" @tap="closeLogin" @touchmove.stop.prevent="noop">
      <view class="login-card" @tap.stop="noop" @touchmove.stop.prevent="noop">
        <view class="lc-title">{{ platformName }}登录</view>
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

        <button v-if="!isDouyin" class="avatar-pick" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
          <image v-if="avatarUrl" :src="avatarUrl" class="avatar-pick-img" mode="aspectFill" />
          <view v-else class="avatar-pick-ph">
            <text class="camera">📷</text>
            <text class="ap-text">更换头像</text>
          </view>
        </button>
        <view v-else class="avatar-pick" @tap="chooseDouyinAvatar">
          <image v-if="avatarUrl" :src="avatarUrl" class="avatar-pick-img" mode="aspectFill" />
          <view v-else class="avatar-pick-ph">
            <text class="camera">📷</text>
            <text class="ap-text">更换头像</text>
          </view>
        </view>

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

    <app-tabbar active="mine" />
    <!-- #endif -->
  </view>
</template>

<script>
import { ledgerRecordDays, ledgerRecordCount, ledgerSampleCount } from '@/shared/ledger.js'
// #ifdef H5
import { store, loadAll } from '@/h5/store.h5.js'
import { dataApi } from '@/h5/api/index.h5.js'
import { ledgerHasAnyData } from '@/shared/state.js'
import { getNav } from '@/shared/nav.js'
import { themeState, setTheme } from '@/shared/theme.js'
import AppTabbar from '@/components/app-tabbar.vue'

export default {
  components: { AppTabbar },
  data() {
    return {
      store,
      statusBarStyle: '',
      navTitleStyle: '',
      appVersion: __APP_VERSION__
    }
  },
  computed: {
    theme() { return themeState.current },
    recordDays() { return ledgerRecordDays(this.store) },
    recordCount() { return ledgerRecordCount(this.store) },
    hasAny() { return ledgerHasAnyData() },
    sampleCount() { return ledgerSampleCount(this.store) }
  },
  onLoad() {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navTitleStyle = 'height:' + nav.navBar + 'px'
    loadAll()
  },
  methods: {
    selectTheme(k) {
      setTheme(k)
    },
    onLoginTap() {
      uni.showModal({
        title: '登录',
        content: '登录功能将在微信 / 抖音小程序版上线，当前网页版免登录使用，数据保存在本机账本中。',
        showCancel: false,
        confirmText: '知道了'
      })
    },
    openTaxonomy() {
      uni.navigateTo({ url: '/pages/settings/taxonomy/index' })
    },
    confirmModal(title, content, confirmText = '确定') {
      return new Promise((resolve) => {
        uni.showModal({
          title,
          content,
          confirmText,
          success: (r) => resolve(!!r.confirm),
          fail: () => resolve(false)
        })
      })
    },
    pickJsonFile() {
      return new Promise((resolve, reject) => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = '.json,application/json'
        input.style.display = 'none'
        document.body.appendChild(input)
        input.onchange = () => {
          const file = input.files && input.files[0]
          document.body.removeChild(input)
          if (!file) return resolve(null)
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result || ''))
          reader.onerror = () => reject(new Error('读取文件失败'))
          reader.readAsText(file)
        }
        input.click()
      })
    },
    async onBackup() {
      try {
        uni.showLoading({ title: '导出中…', mask: true })
        const data = await dataApi.backup()
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const d = new Date()
        const pad = (n) => String(n).padStart(2, '0')
        const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`
        const a = document.createElement('a')
        a.href = url
        a.download = `keeping-accounts-backup-${stamp}.json`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        setTimeout(() => URL.revokeObjectURL(url), 1000)
        uni.hideLoading()
        uni.showToast({ icon: 'success', title: '备份已导出' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '导出失败' })
      }
    },
    async onImport() {
      let text = ''
      try {
        text = await this.pickJsonFile()
      } catch (e) {
        return uni.showToast({ icon: 'none', title: e.message || '读取文件失败' })
      }
      if (text == null) return
      let payload = null
      try {
        payload = JSON.parse(text)
      } catch (e) {
        return uni.showToast({ icon: 'none', title: '不是有效的 JSON 文件' })
      }
      if (!payload || payload.app !== 'keeping-accounts' || !payload.data) {
        return uni.showToast({ icon: 'none', title: '备份文件格式不正确' })
      }
      const ok = await this.confirmModal('导入账单', '将用备份文件覆盖当前全部账单（含示例与手动添加），不可恢复，确定继续？', '覆盖导入')
      if (!ok) return
      try {
        uni.showLoading({ title: '导入中…', mask: true })
        const res = await dataApi.importBackup(payload)
        await loadAll(true)
        uni.hideLoading()
        const c = res.counts || {}
        uni.showToast({ icon: 'none', title: `已导入：支出${c.expenses || 0} 收入${c.incomes || 0} 还款${c.creditPayments || 0} 愿望${c.wishes || 0}` })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '导入失败' })
      }
    },
    async onLoadSample() {
      if (this.hasAny) return uni.showToast({ icon: 'none', title: '已有数据时不可载入示例' })
      const ok = await this.confirmModal('载入示例', '当前账本为空，将写入示例数据（带示例标记，可随时清空），确定继续？')
      if (!ok) return
      try {
        uni.showLoading({ title: '载入中…', mask: true })
        await dataApi.loadSample()
        await loadAll(true)
        uni.hideLoading()
        uni.showToast({ icon: 'success', title: '示例数据已载入' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '载入失败' })
      }
    },
    async onClearSample() {
      if (this.sampleCount === 0) return uni.showToast({ icon: 'none', title: '当前没有示例数据' })
      const ok = await this.confirmModal('清空示例', `将删除 ${this.sampleCount} 条示例数据，你手动添加的记录不受影响，确定继续？`, '清空示例')
      if (!ok) return
      try {
        uni.showLoading({ title: '清理中…', mask: true })
        await dataApi.clearSample()
        await loadAll(true)
        uni.hideLoading()
        uni.showToast({ icon: 'success', title: '示例数据已清空' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '清理失败' })
      }
    },
    async onClearAll() {
      if (!this.hasAny) return uni.showToast({ icon: 'none', title: '账本已经是空的' })
      const ok = await this.confirmModal('清空全部', '将删除全部账单（含示例与手动添加），并把分类、账户字典恢复默认，不可恢复，确定继续？', '全部删除')
      if (!ok) return
      try {
        uni.showLoading({ title: '清空中…', mask: true })
        await dataApi.clearAll()
        await loadAll(true)
        uni.hideLoading()
        uni.showToast({ icon: 'success', title: '已清空全部数据' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '清空失败' })
      }
    }
  }
}
// #endif

// #ifdef MP
import { store, loadAll, loginWith, logout, refreshUser } from '@/mp/store.mp.js'
import { userApi, dataApi } from '@/mp/api/index.mp.js'
import { getPlatform, getPlatformName } from '@/mp/platform.mp.js'
import { ledgerHasAnyData } from '@/shared/state.js'
import { getNav } from '@/shared/nav.js'
import { themeState, setTheme } from '@/shared/theme.js'
import AppTabbar from '@/components/app-tabbar.vue'

export default {
  components: { AppTabbar },
  data() {
    return {
      store,
      statusBarStyle: '',
      navTitleStyle: '',
      appVersion: __APP_VERSION__,
      loginShow: false,
      profileShow: false,
      avatarUrl: '',
      nickname: '',
      phoneInput: '',
      loginAttempts: 0,
      logging: false
    }
  },
  computed: {
    theme() { return themeState.current },
    platformName() { return getPlatformName() },
    isDouyin() { return getPlatform() === 'toutiao' },
    user() {
      return this.store.user || {}
    },
    recordDays() { return ledgerRecordDays(this.store) },
    recordCount() { return ledgerRecordCount(this.store) },
    hasAny() { return ledgerHasAnyData() },
    sampleCount() { return ledgerSampleCount(this.store) }
  },
  onLoad() {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navTitleStyle = 'height:' + nav.navBar + 'px'
    loadAll()
  },
  onShow() {
    // #ifdef MP
    try { uni.hideTabBar({ animation: false, fail() {} }) } catch (e) {}
    // #endif
    if (this.store.logged) refreshUser()
  },
  methods: {
    noop() {},
    openTaxonomy() {
      uni.navigateTo({ url: '/pages/settings/taxonomy/index' })
    },
    selectTheme(k) {
      setTheme(k)
    },
    confirmModal(title, content, confirmText = '确定') {
      return new Promise((resolve) => {
        uni.showModal({
          title,
          content,
          confirmText,
          success: (r) => resolve(!!r.confirm),
          fail: () => resolve(false)
        })
      })
    },
    ensureLoggedInForData() {
      if (!this.store.logged) {
        uni.showToast({ icon: 'none', title: '请先登录后操作' })
        return false
      }
      return true
    },
    copyBackupText(text) {
      uni.setClipboardData({
        data: text,
        success: () => uni.showToast({ icon: 'success', title: '备份 JSON 已复制' })
      })
    },
    maskPhone(p) {
      return p ? p.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') : ''
    },
    openLogin() {
      if (this.isDouyin) return this.doDouyinLogin()
      this.avatarUrl = ''
      this.nickname = ''
      this.loginAttempts = 0
      this.loginShow = true
    },
    closeLogin() {
      this.loginShow = false
    },
    async doDouyinLogin() {
      if (this.logging) return
      this.logging = true
      uni.showLoading({ title: '登录中…', mask: true })
      try {
        // 抖音端直接走端内登录授权，由抖音云注入 openid 并返回用户资料
        const loginRes = await userApi.login()
        const openid = loginRes.openid
        const remote = loginRes.profile || {}
        const profile = {
          nickname: remote.nickname || this.user.nickname || '抖音用户',
          avatarUrl: remote.avatarUrl || this.user.avatarUrl || ''
        }
        await loginWith({ openid, ...profile, platform: 'toutiao' })
        uni.hideLoading()
        uni.showToast({ icon: 'success', title: '登录成功' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: (e && e.message) || '登录失败，请重试' })
      } finally {
        this.logging = false
      }
    },
    chooseDouyinAvatar() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const p = res.tempFilePaths && res.tempFilePaths[0]
          if (p) this.avatarUrl = p
        }
      })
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
          nickname: this.nickname.trim() || (this.platformName + '用户'),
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
        nickname: this.nickname.trim() || (this.platformName + '用户'),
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
    async onBackup() {
      if (!this.ensureLoggedInForData()) return
      uni.showLoading({ title: '导出中…', mask: true })
      try {
        const res = await dataApi.backup()
        const payload = {
          app: res.app || 'keeping-accounts',
          version: res.version || 1,
          exportedAt: res.exportedAt || new Date().toISOString(),
          data: res.data || {}
        }
        const text = JSON.stringify(payload, null, 2)
        const d = new Date()
        const pad = (n) => String(n).padStart(2, '0')
        const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`
        const fileName = `keeping-accounts-backup-${stamp}.json`
        const wxapi = typeof wx !== 'undefined' ? wx : null
        if (!wxapi || !wxapi.env || !wxapi.getFileSystemManager) {
          uni.hideLoading()
          return this.copyBackupText(text)
        }
        const filePath = `${wxapi.env.USER_DATA_PATH}/${fileName}`
        wxapi.getFileSystemManager().writeFile({
          filePath,
          data: text,
          encoding: 'utf8',
          success: () => {
            uni.hideLoading()
            if (wxapi.shareFileMessage) {
              wxapi.shareFileMessage({
                filePath,
                fileName,
                success: () => uni.showToast({ icon: 'success', title: '备份已导出' }),
                fail: () => this.copyBackupText(text)
              })
            } else {
              this.copyBackupText(text)
            }
          },
          fail: () => {
            uni.hideLoading()
            this.copyBackupText(text)
          }
        })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '导出失败' })
      }
    },
    onImport() {
      if (!this.ensureLoggedInForData()) return
      const wxapi = typeof wx !== 'undefined' ? wx : null
      if (!wxapi || !wxapi.chooseMessageFile || !wxapi.getFileSystemManager) {
        return uni.showToast({ icon: 'none', title: '当前环境不支持选择文件' })
      }
      wxapi.chooseMessageFile({
        count: 1,
        type: 'file',
        extension: ['json'],
        success: (res) => {
          const file = res.tempFiles && res.tempFiles[0]
          if (!file) return
          wxapi.getFileSystemManager().readFile({
            filePath: file.path,
            encoding: 'utf8',
            success: async (r) => {
              let payload = null
              try {
                payload = JSON.parse(r.data)
              } catch (e) {
                return uni.showToast({ icon: 'none', title: '不是有效的 JSON 文件' })
              }
              if (!payload || payload.app !== 'keeping-accounts' || !payload.data) {
                return uni.showToast({ icon: 'none', title: '备份文件格式不正确' })
              }
              const ok = await this.confirmModal('导入账单', '将用备份文件覆盖当前全部账单（含示例与手动添加），不可恢复，确定继续？', '覆盖导入')
              if (!ok) return
              uni.showLoading({ title: '导入中…', mask: true })
              try {
                const out = await dataApi.importBackup(payload)
                await loadAll(true)
                uni.hideLoading()
                const c = (out && out.stats) || {}
                const n = (x) => (x && x.add) || 0
                uni.showToast({ icon: 'none', title: `已导入：支出${n(c.expenses)} 收入${n(c.incomes)} 还款${n(c.creditPayments)} 愿望${n(c.wishes)}` })
              } catch (e) {
                uni.hideLoading()
                uni.showToast({ icon: 'none', title: e.message || '导入失败' })
              }
            },
            fail: () => uni.showToast({ icon: 'none', title: '读取文件失败' })
          })
        },
        fail: (err) => {
          if (err && /cancel/i.test(err.errMsg || '')) return
          uni.showToast({ icon: 'none', title: '选择文件失败' })
        }
      })
    },
    async onLoadSample() {
      if (!this.ensureLoggedInForData()) return
      if (this.hasAny) return uni.showToast({ icon: 'none', title: '已有数据时不可载入示例' })
      const ok = await this.confirmModal('载入示例', '当前账本为空，将写入示例数据（带示例标记，可随时清空），确定继续？')
      if (!ok) return
      uni.showLoading({ title: '载入中…', mask: true })
      try {
        await dataApi.loadSample()
        await loadAll(true)
        uni.hideLoading()
        uni.showToast({ icon: 'success', title: '示例数据已载入' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '载入失败' })
      }
    },
    async onClearSample() {
      if (!this.ensureLoggedInForData()) return
      if (this.sampleCount === 0) return uni.showToast({ icon: 'none', title: '当前没有示例数据' })
      const ok = await this.confirmModal('清空示例', `将删除 ${this.sampleCount} 条示例数据，你手动添加的记录不受影响，确定继续？`, '清空示例')
      if (!ok) return
      uni.showLoading({ title: '清理中…', mask: true })
      try {
        await dataApi.clearSample()
        await loadAll(true)
        uni.hideLoading()
        uni.showToast({ icon: 'success', title: '示例数据已清空' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '清理失败' })
      }
    },
    async onClearAll() {
      if (!this.ensureLoggedInForData()) return
      if (!this.hasAny) return uni.showToast({ icon: 'none', title: '账本已经是空的' })
      const ok = await this.confirmModal('清空全部', '将删除全部账单（含示例与手动添加），并把分类、账户字典恢复默认，不可恢复，确定继续？', '全部删除')
      if (!ok) return
      uni.showLoading({ title: '清空中…', mask: true })
      try {
        await dataApi.clearAll()
        await loadAll(true)
        uni.hideLoading()
        uni.showToast({ icon: 'success', title: '已清空全部数据' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '清空失败' })
      }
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
  color: var(--text-main, $text-main);
  font-size: $fs-nav;
  font-weight: 800;
  display: flex;
  align-items: center;
}
.nav-project {
  font-size: $fs-sub;
  font-weight: 700;
  color: var(--text-sub, $text-sub);
  letter-spacing: 1rpx;
}
.ver-foot {
  text-align: center;
  font-size: $fs-caption;
  color: var(--text-muted, $text-muted);
  padding: 36rpx 0 8rpx;
}
.body { padding: $sp-5 $sp-6; }

/* 登录占位卡（后期小程序登录） */
.login-h5 {
  display: flex;
  align-items: center;
  padding: 28rpx;
  margin-bottom: $sp-4;
}
.lh-avatar {
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  background: var(--brand-soft, $line);
  color: var(--brand-text, $brand);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.lh-svg { width: 44rpx; height: 44rpx; display: block; }
.lh-info { flex: 1; min-width: 0; margin-left: $sp-4; }
.lh-name {
  font-size: $fs-body;
  font-weight: 800;
  color: var(--text-main, $text-main);
  line-height: 1.3;
}
.lh-desc {
  margin-top: 4rpx;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
  line-height: 1.4;
}
.lh-btn {
  flex-shrink: 0;
  margin-left: $sp-3;
  padding: 14rpx 32rpx;
  border-radius: $radius-pill;
  background: var(--brand, $brand);
  color: var(--brand-contrast, #fff);
  font-size: 26rpx;
  font-weight: 800;
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-btn, none);
}

/* 未登录 */
.guest {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 80rpx;
}
.wx-login-btn {
  width: 100%;
  box-sizing: border-box;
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
.dy-login-btn {
  background: #161823;
  color: #fff;
  gap: 12rpx;
  .dy-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40rpx;
    height: 40rpx;
    border-radius: 50%;
    background: #fe2c55;
    color: #fff;
    font-size: 24rpx;
    font-weight: 900;
    line-height: 1;
    box-shadow: 3rpx 0 0 #25f4ee;
  }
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
  border-radius: var(--icon-radius, 50%);
  border: var(--icon-border-w, 0rpx) solid var(--icon-border, transparent);
  background: var(--brand-soft, #d1fae5);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.avatar-img { width: 100%; height: 100%; }
.avatar-ph {
  font-size: $fs-card-amount;
  font-weight: 800;
  color: var(--brand-text, #0b8a68);
}
.user-info { flex: 1; margin-left: $sp-5; min-width: 0; }
.user-name-row { display: flex; align-items: center; flex-wrap: wrap; }
.user-name { font-size: $fs-title; font-weight: 800; color: var(--text-main, $text-main); }
.user-phone {
  font-size: $fs-caption;
  color: #0b8a68;
  background: #d1fae5;
  border-radius: $radius-pill;
  padding: 2rpx $sp-3;
  margin-left: 14rpx;
}
.user-sub { font-size: $fs-caption; color: var(--text-sub, $text-muted); margin-top: $sp-1; }
.user-arrow { font-size: $fs-card-amount; color: var(--text-muted, #cbd5e1); }
.stat-card {
  margin-top: $sp-4;
  display: flex;
  align-items: center;
  padding: 30rpx 28rpx;
}
.stat-cell {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 48rpx;
  padding: 0;
  min-width: 0;
}
.stat-ico {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: var(--brand-soft, #e6f2ff);
  color: var(--brand-text, $brand);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.stat-svg { width: 36rpx; height: 36rpx; display: block; }
.stat-emoji { font-size: 34rpx; line-height: 1; }
.stat-info {
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 10rpx;
}
.stat-label {
  font-size: 24rpx;
  color: var(--text-sub, $text-muted);
  white-space: nowrap;
}
.stat-num-row {
  display: flex;
  align-items: baseline;
  gap: 4rpx;
  margin-top: 0;
  white-space: nowrap;
}
.stat-num {
  font-size: 42rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
  line-height: 1.15;
}
.stat-unit { font-size: 24rpx; color: var(--text-sub, $text-muted); font-weight: 600; }

/* 留一笔横幅 */
.write-banner {
  margin-top: 24rpx;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 26rpx 20rpx 26rpx 28rpx;
  border-radius: var(--radius-card, $radius-card);
  background: var(--hero-bg, linear-gradient(135deg, #7dbeff 0%, #4f9cf9 55%, #3b82f6 100%));
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  box-shadow: var(--shadow-card, none);
}
.wb-left { flex: 1; min-width: 0; color: var(--hero-text, #fff); }
.wb-title {
  font-size: 46rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  line-height: 1.2;
  color: var(--hero-text, #fff);
}
.theme-b .wb-title {
  color: #2b2b2b;
  text-shadow: none;
}
.wb-sub {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: var(--hero-sub, rgba(255, 255, 255, 0.86));
}
.wb-line {
  width: 150rpx;
  height: 8rpx;
  margin-top: 18rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.42);
}
.theme-b .wb-line { background: rgba(43, 43, 43, 0.22); }
.wb-mascot {
  width: 224rpx;
  height: 224rpx;
  flex-shrink: 0;
  margin: -24rpx -6rpx -30rpx 0;
  filter: drop-shadow(0 10rpx 14rpx rgba(0, 0, 0, 0.14));
}
.theme-b .wb-mascot {
  filter: none;
}
.menu-card { margin-top: $sp-4; padding: 0 $sp-6; }
.menu-item {
  display: flex;
  align-items: center;
  padding: 30rpx 0;
  border-bottom: 1rpx solid var(--line-soft, $line-soft);
  &:last-child { border-bottom: none; }
}
.menu-icon { font-size: 34rpx; margin-right: $sp-4; }
.menu-name { flex: 1; font-size: $fs-body; font-weight: 600; color: var(--text-main, $text-main); }
.menu-state { font-size: $fs-caption; color: var(--text-muted, $text-muted); margin-right: $sp-2; }
.menu-arrow { font-size: $fs-nav; color: var(--text-muted, #cbd5e1); }
.style-item { gap: 8rpx; }
.seg {
  display: flex;
  gap: 6rpx;
  padding: 6rpx;
  border-radius: 999rpx;
  background: var(--seg-bg, $line);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  flex-shrink: 0;
}
.seg-btn {
  display: flex;
  align-items: center;
  gap: 4rpx;
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  font-size: 24rpx;
  font-weight: 700;
  color: var(--text-sub, $text-sub);
  white-space: nowrap;
  transition: all 0.18s ease;
  &.on {
    background: var(--seg-on-bg, $brand);
    color: var(--seg-on-text, #fff);
    box-shadow: none;
  }
}
.seg-emoji { font-size: 24rpx; line-height: 1; }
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

/* 数据管理 */
.data-card { margin-top: $sp-4; padding: $pad-card; }
.data-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: $sp-4;
}
.data-title {
  font-size: $fs-body;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.data-sub {
  margin-top: 4rpx;
  font-size: $fs-caption;
  color: var(--text-muted, $text-muted);
}
.data-badge {
  font-size: 24rpx;
  font-weight: 700;
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
  background: var(--brand-soft, $line-soft);
  color: var(--brand-text, $text-sub);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  white-space: nowrap;
}
.data-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.data-btn {
  width: calc((100% - 16rpx) / 2);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 20rpx 22rpx;
  border-radius: var(--radius-sub, $radius-chip);
  background: var(--card-soft, $line-soft);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  transition: opacity 0.18s ease;
}
.db-ico { font-size: 32rpx; line-height: 1; margin-bottom: 10rpx; }
.db-name {
  font-size: 27rpx;
  font-weight: 700;
  color: var(--text-main, $text-main);
}
.db-tip {
  margin-top: 4rpx;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
  line-height: 1.4;
}
.data-danger {
  margin-top: 16rpx;
  display: flex;
  align-items: center;
  gap: 10rpx;
  padding: 20rpx 22rpx;
  border-radius: var(--radius-sub, $radius-chip);
  background: rgba(239, 68, 68, 0.08);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  transition: opacity 0.18s ease;
}
.dd-ico { font-size: 30rpx; line-height: 1; }
.dd-name {
  font-size: 27rpx;
  font-weight: 700;
  color: var(--danger, #ef4444);
  flex-shrink: 0;
}
.dd-tip {
  flex: 1;
  text-align: right;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
}
.data-btn.disabled,
.data-danger.disabled {
  opacity: 0.4;
}


/* 弹窗 */
.mask {
  position: fixed;
  left: 0; top: 0; right: 0; bottom: 0;
  background: rgba(15, 23, 42, 0.55);
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48rpx 40rpx;
  overflow-y: auto;
}
.login-card {
  width: 100%;
  max-width: 420px;
  max-height: 86vh;
  overflow-y: auto;
  box-sizing: border-box;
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
