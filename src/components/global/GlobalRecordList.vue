<template>
  <!-- 扁平列表：首页最近记录等 -->
  <view v-if="variant === 'recent'" class="recent-list">
    <template v-for="(it, idx) in items" :key="it.id || it._id || idx">
      <slot name="row" :item="it" :index="idx">
        <view
          class="recent-item"
          @tap="$emit('item-tap', it, idx)"
          @longpress="$emit('item-longpress', it, idx)"
        >
          <view class="recent-ico" :style="{ background: it.tone }">{{ it.icon }}</view>
          <view class="recent-info">
            <view class="recent-name">{{ it.title || it.note }}</view>
            <view class="recent-sub">{{ it.sub }}</view>
          </view>
          <view class="recent-amt amount" :class="it.amountClass">
            {{ it.amountText }}
          </view>
        </view>
      </slot>
    </template>
  </view>

  <!-- 分组列表：流水 / 分类明细 -->
  <view v-else class="grl-view" :class="'is-' + variant">
    <template v-for="g in groups" :key="g.date || g.key">
      <view class="day-group">
        <slot name="day" :group="g">
          <view class="day-head">
            <template v-if="variant === 'timeline'">
              <view class="day-left">
                <view class="tl-dot" :class="{ inc: g.kind === 'income' }"></view>
                <text class="day-date">{{ g.date }}</text>
              </view>
              <view class="day-right">
                <text class="day-total amount" :class="g.kind === 'income' ? 'ds-inc' : 'ds-exp'">¥{{ g.totalText }}</text>
              </view>
            </template>
            <template v-else>
              <text class="day-date">{{ g.date || g.dateLabel }}</text>
              <text class="day-total amount">-¥{{ g.totalText }}</text>
            </template>
          </view>
        </slot>

        <view class="day-list">
          <template v-for="(it, idx) in g.items" :key="it._id || it.id || idx">
            <slot name="row" :item="it" :index="idx" :group="g">
              <view
                class="card rec-card"
                @tap="$emit('item-tap', it, g)"
                @longpress="$emit('item-longpress', it, g)"
              >
                <view class="ri-dot" :style="{ background: it.tone }">{{ it.icon }}</view>
                <view class="ri-main">
                  <view class="ri-note">{{ it.note || it.title }}</view>
                  <view class="ri-sub">{{ it.sub }}</view>
                </view>
                <view class="ri-amount amount" :class="it.amountClass">{{ it.amountText }}</view>
              </view>
            </slot>
          </template>
        </view>
      </view>
    </template>

    <view v-if="!groups || !groups.length" class="grl-empty">
      <slot name="empty">{{ emptyText }}</slot>
    </view>
  </view>
</template>

<script>
// 全局公用记录列表：支持时间线分组、普通分组、首页最近记录三种形态；
// 数据由页面整理后传入，行内容可通过 row/day/empty 插槽自定义。
export default {
  name: 'GlobalRecordList',
  props: {
    // timeline（流水时间线）| plain（分类明细）| recent（最近记录）
    variant: { type: String, default: 'timeline' },
    // 分组数据：{ date, dateLabel?, kind?, totalText, items }
    groups: { type: Array, default: () => [] },
    // 扁平数据（recent 形态）
    items: { type: Array, default: () => [] },
    emptyText: { type: String, default: '' }
  },
  emits: ['item-tap', 'item-longpress']
}
</script>

<style lang="scss" scoped>
/* ---------- 分组列表 ---------- */
.day-group {
  margin-bottom: $sp-5;
  padding-left: 26rpx;
  position: relative;
}
.is-timeline .day-group::before {
  content: '';
  position: absolute;
  left: 7rpx;
  top: 26rpx;
  bottom: 0;
  width: 2rpx;
  background: var(--line, $line);
}
.is-timeline .day-group:last-child::before { display: none; }
.is-plain .day-group::before {
  content: '';
  position: absolute;
  left: 4rpx;
  top: 12rpx;
  bottom: 6rpx;
  width: 4rpx;
  border-radius: 4rpx;
  background: var(--line, $line);
}
.is-plain .day-group:last-child::before { bottom: 0; }
.day-head {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: $sp-1 0 $sp-2;
}
.is-plain .day-head {
  padding: 4rpx 0 12rpx;
}
.day-left {
  display: flex;
  align-items: center;
  gap: 10rpx;
}
.tl-dot {
  position: absolute;
  left: -26rpx;
  top: 50%;
  margin-top: -8rpx;
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: #ef4444;
  border: 3rpx solid var(--card, #fff);
  box-sizing: border-box;
}
.tl-dot.inc { background: #22c55e; }
.day-date {
  font-size: $fs-sub;
  font-weight: 700;
  color: var(--text-sub, $text-sub);
}
.is-plain .day-date {
  font-size: 26rpx;
}
.is-plain .ri-dot {
  font-size: 36rpx;
}
.is-timeline .ri-dot {
  line-height: 1;
}
.is-timeline .day-date {
  font-size: $fs-body;
  font-weight: 800;
  color: var(--text-main, $text-main);
}
.day-right { display: flex; gap: $sp-4; font-size: 28rpx; }
.day-total {
  font-size: 26rpx;
  font-weight: 800;
  color: #ef4444;
}
.is-timeline .day-total { font-size: 28rpx; font-weight: 700; }
.is-timeline .day-total.ds-exp { color: #ef4444; }
.is-timeline .day-total.ds-inc { color: #22c55e; }
.day-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}
.rec-card {
  display: flex;
  align-items: center;
  padding: $sp-5;
}
.ri-dot {
  width: 72rpx;
  height: 72rpx;
  border-radius: var(--icon-radius, 50%);
  border: var(--icon-border-w, 0rpx) solid var(--icon-border, transparent);
  box-shadow: var(--icon-shadow, none);
  background: var(--brand-soft, $brand);
  color: var(--text-main, $text-main);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34rpx;
  font-weight: 600;
  margin-right: $sp-4;
  flex-shrink: 0;
}
.ri-main { flex: 1; min-width: 0; }
.ri-note {
  font-size: $fs-body;
  color: var(--text-main, $text-main);
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ri-sub {
  font-size: $fs-sub;
  color: var(--text-sub, $text-sub);
  margin-top: 6rpx;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ri-amount {
  font-size: $fs-action;
  font-weight: 700;
  color: #ef4444;
  flex-shrink: 0;
  margin-left: 16rpx;
}
.is-timeline .ri-amount {
  margin-left: 0;
  color: #111827;
}
.is-timeline .ri-amount.expense,
.is-timeline .ri-amount.income { color: #111827; }
.theme-b .ri-amount { font-weight: 900; }
.grl-empty {
  text-align: center;
  color: var(--text-muted, $text-muted);
  font-size: $fs-sub;
  padding: 80rpx 0;
}

/* ---------- 最近记录 ---------- */
.recent-list { display: block; }
.recent-item {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 20rpx 0;
  border-bottom: 1rpx solid var(--line, $line);
}
.theme-b .recent-item {
  border-bottom: 2rpx dashed #e4d5b7;
}
.recent-item:last-child {
  border-bottom: none;
  padding-bottom: 8rpx;
}
.recent-ico {
  width: 76rpx;
  height: 76rpx;
  border-radius: var(--icon-radius, 50%);
  border: var(--icon-border-w, 0rpx) solid var(--icon-border, transparent);
  box-shadow: var(--icon-shadow, none);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36rpx;
  line-height: 1;
  flex-shrink: 0;
}
.recent-info {
  flex: 1;
  min-width: 0;
}
.recent-name {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--text-main, $text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.recent-sub {
  margin-top: 4rpx;
  font-size: 24rpx;
  color: var(--text-muted, $text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.recent-amt {
  flex-shrink: 0;
  font-size: 30rpx;
  font-weight: 800;
}
.recent-amt.is-expense { color: var(--expense-amt, $text-main); }
.recent-amt.is-income { color: var(--income-amt, $income); }
.theme-b .recent-amt {
  font-weight: 900;
}
</style>