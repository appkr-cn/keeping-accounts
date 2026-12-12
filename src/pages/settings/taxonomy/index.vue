<template>
  <view class="page-wrap">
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

      <view class="tip">删除后，已有账单中对应的分类或账户会显示为「其他」。</view>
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
// #ifdef MP-WEIXIN
import { store } from '@/mp/store.mp.js'
import { metaApi } from '@/mp/meta/index.mp.js'
// #endif
import { META_GROUPS } from '@/shared/config.js'
import { getNav } from '@/shared/nav.js'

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
      // #ifdef MP-WEIXIN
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
.top {
  background: $card;
  margin: $sp-5 $sp-6 0;
  padding: $sp-6;
  border-radius: $radius-card;
}
.nav-row {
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
  color: $text-main;
  margin-left: -16rpx;
}
.nav-title {
  flex: 1;
  text-align: center;
  color: $text-main;
  font-size: $fs-nav;
  font-weight: 700;
}
.edit-btn {
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: $fs-body;
  color: $brand;
  font-weight: 600;
  margin-right: -16rpx;
}
.body { padding: $sp-5 $sp-6; }

.group-card { padding: $pad-card; margin-bottom: $sp-4; }
.group-title {
  font-size: $fs-body;
  font-weight: 700;
  color: $text-main;
  margin-bottom: $sp-4;
}
.grid {
  display: flex;
  flex-wrap: wrap;
  gap: $sp-3;
}
.grid-item {
  width: calc((100% - 32rpx) / 3);
  box-sizing: border-box;
  background: $line;
  border-radius: $radius-chip;
  padding: 22rpx 12rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.gi-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
}
.dot {
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  margin-bottom: 10rpx;
  flex-shrink: 0;
}
.gi-name {
  font-size: $fs-sub;
  color: $text-main;
  text-align: center;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  max-width: 100%;
}
.gi-ops {
  display: flex;
  align-items: center;
  gap: $sp-4;
  margin-top: $sp-3;
}
.op { font-size: $fs-caption; color: $text-sub; }
.op.danger { color: $expense; }
.add-item {
  border: 2rpx dashed $line;
  background: transparent;
  justify-content: center;
  min-height: 108rpx;
}
.add-plus { font-size: $fs-title; color: $brand; line-height: 1; }
.add-label { font-size: $fs-caption; color: $brand; margin-top: 6rpx; }
.group-empty {
  width: 100%;
  font-size: $fs-sub;
  color: $text-muted;
  padding: $sp-3 0;
}
.tip {
  font-size: $fs-caption;
  color: $text-muted;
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
  padding: 0 56rpx;
}
.editor-card {
  width: 100%;
  background: $card;
  border-radius: 28rpx;
  padding: 40rpx 36rpx;
}
.ec-title { font-size: $fs-title; font-weight: 700; text-align: center; color: $text-main; }
.ec-input {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  background: $line-soft;
  border-radius: $radius-chip;
  padding: 0 $sp-5;
  font-size: $fs-body;
  color: $text-main;
  margin-top: $sp-6;
}
.ec-ph { color: $text-muted; }
.ec-btns { display: flex; gap: $sp-4; margin-top: 36rpx; }
.ec-btn {
  flex: 1;
  text-align: center;
  padding: $sp-5 0;
  border-radius: $radius-pill;
  font-size: $fs-action;
  font-weight: 600;
  &.cancel { background: $line; color: $text-sub; }
  &.ok { background: $brand; color: #fff; }
}
</style>
