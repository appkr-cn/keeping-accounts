<template>
  <view class="stack-box">
    <view class="stack-track">
      <view
        v-for="(it, i) in normalized"
        :key="i"
        class="stack-seg"
        :style="{ width: pct(it.value) + '%', background: it.color }"
      ></view>
    </view>
    <view class="stack-legend">
      <view class="lg-item" v-for="(it, i) in normalized" :key="'lg-' + i">
        <view class="lg-left">
          <view class="lg-dot" :style="{ background: it.color }"></view>
          <text class="lg-name">{{ it.name }}</text>
        </view>
        <text class="lg-val amount">¥{{ fmt(it.value) }}</text>
      </view>
    </view>
  </view>
</template>

<script>
import { store } from '@/shared/state.js'
import { metaMaps } from '@/shared/config.js'

export default {
  name: 'CategoryStack',
  props: {
    data: { type: Array, default: () => [] },
    // 总支出，缺省时按明细合计兜底
    total: { type: [Number, String], default: null }
  },
  data() {
    return {
      store,
      normalized: []
    }
  },
  computed: {
    sum() {
      if (this.total !== null && this.total !== undefined && this.total !== '') return Number(this.total)
      return this.normalized.reduce((a, b) => a + Number(b.value || 0), 0)
    }
  },
  watch: {
    data: {
      handler() { this.normalize() },
      deep: true,
      immediate: true
    }
  },
  methods: {
    fmt(v) { return Number(v || 0).toFixed(2) },
    pct(v) {
      if (this.sum <= 0) return 0
      return Number((Number(v || 0) / this.sum * 100).toFixed(1))
    },
    normalize() {
      const cm = metaMaps(this.store.meta).categoryMap
      this.normalized = (this.data || []).map((d) => {
        const key = d.category || d.key || d.name
        const conf = cm[key]
        return {
          name: d.name || (conf ? conf.name : key),
          value: Number(d.amount != null ? d.amount : d.value || 0),
          color: d.color || (conf ? conf.color : '#94a3b8')
        }
      }).filter((d) => d.value > 0)
    }
  }
}
</script>

<style lang="scss" scoped>
.stack-box {
  width: 100%;
}
.stack-track {
  display: flex;
  gap: 4rpx;
  height: 36rpx;
  background: $line;
  border-radius: 12rpx;
  overflow: hidden;
}
.stack-seg {
  height: 100%;
}
.stack-legend {
  display: flex;
  flex-wrap: wrap;
  gap: $sp-4 $sp-5;
  margin-top: 18rpx;
}
.lg-item {
  width: calc((100% - 24rpx) / 2);
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 6rpx 0;
}
.lg-left {
  display: flex;
  align-items: baseline;
}
.lg-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  margin-right: 10rpx;
  flex-shrink: 0;
}
.lg-name {
  font-size: $fs-sub;
  color: $text-sub;
}
.lg-val {
  font-size: $fs-sub;
  color: $text-main;
  font-weight: 600;
}
</style>
