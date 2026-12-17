<template>
  <view class="page-wrap" :class="'theme-' + theme">
    <view class="top">
      <view :style="statusBarStyle"></view>
      <view class="nav-row" :style="navTitleStyle">
        <view class="back-btn" @tap="goBack">‹</view>
        <view class="nav-title">分类与账户管理</view>
        <view class="edit-btn" @tap="toggleEditing">{{ editing ? '完成' : '编辑' }}</view>
      </view>
    </view>

    <view class="body">
      <view class="card group-card" v-for="g in groups" :key="g.key">
        <view class="group-title">{{ g.title }}</view>

        <view class="grid">
          <view class="grid-item" v-for="it in store.meta[g.key]" :key="it.key">
            <view class="gi-main">
              <view v-if="g.hasColor" class="dot" :style="{ background: it.color }"></view>
              <text class="gi-name">{{ it.name }}</text>
            </view>
            <view v-if="editing" class="gi-ops">
              <text class="op" @tap="openEdit(g, it)">改名</text>
              <text class="op danger" @tap="onRemove(g, it)">删除</text>
            </view>
          </view>

          <view v-if="editing" class="grid-item add-item" @tap="openAdd(g)">
            <text class="add-plus">+</text>
            <text class="add-label">新增</text>
          </view>

          <view v-if="!store.meta[g.key].length && !editing" class="group-empty">暂无项目</view>
        </view>
      </view>

    </view>

    <!-- 新增 / 改名弹窗 -->
    <view v-if="editor.show" class="mask" @tap="closeEditor" @touchmove.stop.prevent="noop">
      <view class="editor-card" @tap.stop="noop" @touchmove.stop.prevent="noop">
        <view class="ec-title">{{ editor.item ? '改名' : '新增' }}{{ editor.group.title }}</view>
        <input
          class="ec-input"
          v-model="editor.name"
          :placeholder="`输入${editor.group.title}名称`"
          placeholder-class="ec-ph"
          :focus="true"
        />
        <view class="ec-btns">
          <view class="ec-btn cancel" @tap="closeEditor">取消</view>
          <view class="ec-btn ok" @tap="submitEditor">保存</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
// #ifdef H5
import { store } from '@/h5/store.h5.js'
import { api } from '@/h5/api/index.h5.js'
// #endif
// #ifdef MP
import { store } from '@/mp/store.mp.js'
import { metaApi } from '@/mp/meta/index.mp.js'
// #endif
import { META_GROUPS } from '@/shared/config.js'
import { getNav } from '@/shared/nav.js'
import { themeState } from '@/shared/theme.js'

export default {
  data() {
    return {
      store,
      groups: META_GROUPS,
      statusBarStyle: '',
      navTitleStyle: '',
      editing: false,
      editor: { show: false, group: null, item: null, name: '' }
    }
  },
  computed: {
    theme() { return themeState.current }
  },
  onLoad() {
    const nav = getNav()
    this.statusBarStyle = 'height:' + nav.statusBar + 'px'
    this.navTitleStyle = 'height:' + nav.navBar + 'px'
  },
  methods: {
    noop() {},
    toggleEditing() {
      this.editing = !this.editing
    },
    goBack() {
      const pages = getCurrentPages()
      if (pages.length > 1) {
        uni.navigateBack()
      } else {
        uni.switchTab({ url: '/pages/mine/index' })
      }
    },
    openAdd(g) {
      this.editor = { show: true, group: g, item: null, name: '' }
    },
    openEdit(g, it) {
      this.editor = { show: true, group: g, item: it, name: it.name }
    },
    closeEditor() {
      this.editor.show = false
    },
    genKey() {
      return 'custom_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)
    },
    async saveGroup(key, list) {
      // #ifdef H5
      return api.saveGroup(key, list)
      // #endif
      // #ifdef MP
      return metaApi.saveGroup(key, list)
      // #endif
    },
    async submitEditor() {
      const name = this.editor.name.trim()
      if (!name) return uni.showToast({ icon: 'none', title: '请输入名称' })
      const g = this.editor.group
      const list = [...this.store.meta[g.key]]
      if (this.editor.item) {
        const t = list.find((x) => x.key === this.editor.item.key)
        if (t) t.name = name
      } else {
        const item = g.hasColor
          ? { key: this.genKey(), name, color: '#94a3b8' }
          : { key: this.genKey(), name }
        list.push(item)
      }
      this.store.meta = await this.saveGroup(g.key, list)
      this.editor.show = false
      uni.showToast({ icon: 'success', title: '已保存' })
    },
    onRemove(g, it) {
      uni.showModal({
        title: '删除',
        content: `确定删除「${it.name}」吗？已有账单会显示为其他。`,
        success: async (r) => {
          if (!r.confirm) return
          const list = this.store.meta[g.key].filter((x) => x.key !== it.key)
          this.store.meta = await this.saveGroup(g.key, list)
          uni.showToast({ icon: 'success', title: '已删除' })
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.page-wrap {
  padding-top: 0;
}
.top {
  background: transparent;
  margin: 0;
  padding: 0 $sp-6;
  border-radius: 0;
  border: none;
  box-shadow: none;
}
.nav-row {
  margin-top: 76rpx;
  display: flex;
  align-items: center;
}
.back-btn {
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: $fs-card-amount;
  line-height: 1;
  color: var(--text-main, $text-main);
  margin-left: -16rpx;
}
.nav-title {
  flex: 1;
  text-align: center;
  color: var(--text-main, $text-main);
  font-size: $fs-nav;
  font-weight: 800;
}
.edit-btn {
  min-width: 110rpx;
  height: 58rpx;
  padding: 0 22rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  color: var(--primary-btn-text, #fff);
  font-weight: 700;
  background: var(--primary-btn-bg, $brand);
  border-radius: 999rpx;
  box-shadow: var(--shadow-soft, none);
  white-space: nowrap;
  flex-shrink: 0;
  box-sizing: border-box;
}
.body { padding: $sp-5 $sp-6; }

.group-card { padding: $pad-card; margin-bottom: $sp-4; }
.group-title {
  font-size: $fs-body;
  font-weight: 800;
  color: var(--text-main, $text-main);
  margin-bottom: $sp-4;
}
.grid {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16rpx;
}
.grid-item {
  width: auto;
  min-height: 68rpx;
  box-sizing: border-box;
  background: var(--card-soft, $line);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  border-radius: 999rpx;
  padding: 0 24rpx;
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  white-space: nowrap;
}
.gi-main {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10rpx;
  min-width: 0;
}
.dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  margin-bottom: 0;
  flex-shrink: 0;
}
.gi-name {
  font-size: $fs-sub;
  color: var(--text-main, $text-main);
  text-align: left;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  max-width: 240rpx;
}
.gi-ops {
  display: flex;
  align-items: center;
  gap: 14rpx;
  margin-top: 0;
  flex-shrink: 0;
}
.op { font-size: $fs-caption; color: var(--text-sub, $text-sub); white-space: nowrap; }
.op.danger { color: var(--danger, $expense); }
.add-item {
  border: 2rpx dashed var(--line, $line);
  background: transparent;
  flex-direction: row;
  gap: 8rpx;
}
.add-plus { font-size: $fs-body; color: var(--brand-text, $brand); line-height: 1; }
.add-label { font-size: $fs-caption; color: var(--brand-text, $brand); margin-top: 0; }
.group-empty {
  width: 100%;
  font-size: $fs-sub;
  color: var(--text-muted, $text-muted);
  padding: $sp-3 0;
}
.tip {
  font-size: $fs-caption;
  color: var(--text-muted, $text-muted);
  line-height: 1.7;
  padding: $sp-1 $sp-1;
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
.editor-card {
  width: 100%;
  max-width: 420px;
  max-height: 86vh;
  overflow-y: auto;
  box-sizing: border-box;
  background: var(--card, $card);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  border-radius: 28rpx;
  padding: 40rpx 36rpx;
}
.ec-title { font-size: $fs-title; font-weight: 700; text-align: center; color: var(--text-main, $text-main); }
.ec-input {
  width: 100%;
  box-sizing: border-box;
  height: 88rpx;
  line-height: 88rpx;
  background: var(--line-soft, $line-soft);
  border-radius: $radius-chip;
  padding: 0 $sp-5;
  font-size: $fs-body;
  color: var(--text-main, $text-main);
  margin-top: $sp-6;
}
.ec-ph { color: var(--text-muted, $text-muted); }
.ec-btns { display: flex; gap: $sp-4; margin-top: 36rpx; }
.ec-btn {
  flex: 1;
  text-align: center;
  padding: $sp-5 0;
  border-radius: $radius-pill;
  font-size: $fs-action;
  font-weight: 600;
  &.cancel { background: var(--line, $line); color: var(--text-sub, $text-sub); }
  &.ok { background: var(--primary-btn-bg, $brand); color: var(--primary-btn-text, #fff); }
}
</style>
