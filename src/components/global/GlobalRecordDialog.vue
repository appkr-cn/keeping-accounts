<template>
  <view v-if="show" class="rd-mask" @tap="onClose" @touchmove.stop.prevent="noop">
    <view class="rd-card" @tap.stop="noop" @touchmove.stop.prevent="noop">
      <!-- 头部 tab -->
      <view class="rd-head">
        <slot name="tabs" :tabs="visibleTabs" :active="formType" :switch="switchType">
          <view class="rd-tabs">
            <view
              v-for="t in visibleTabs"
              :key="t.key"
              class="rd-tab"
              :class="{ active: formType === t.key, [t.key]: true }"
              @tap="switchType(t.key)"
            >{{ t.name }}</view>
          </view>
        </slot>
      </view>

      <scroll-view scroll-y class="rd-body">
        <!-- 金额 -->
        <slot name="amount" :amount="amount" :form-type="formType" :recognizing="recognizing">
          <view class="rd-amount">
            <text class="rd-symbol">¥</text>
            <input
              class="rd-amount-input"
              type="digit"
              v-model="amount"
              placeholder="0.00"
              :focus="amountFocus"
              placeholder-class="rd-ph"
            />
            <!-- 截图识别（仅支出/收入） -->
            <view
              v-if="formType === 'expense' || formType === 'income'"
              class="rd-ocr"
              @tap="chooseImage"
            >
              <text>{{ recognizing ? ocrStage : '📷 识别' }}</text>
            </view>
          </view>
        </slot>

        <!-- 支出：分类 -->
        <template v-if="formType === 'expense'">
          <slot name="category" :categories="categories" :active="category">
            <view class="rd-section">
              <view class="rd-sec-title">分类</view>
              <view class="rd-grid">
                <view
                  v-for="c in categories"
                  :key="c.key"
                  class="rd-chip"
                  :class="{ on: category === c.key }"
                  :style="category === c.key ? { background: c.color, borderColor: c.color } : {}"
                  @tap="category = c.key"
                >{{ c.name }}</view>
              </view>
            </view>
          </slot>
        </template>

        <!-- 收入：来源 -->
        <template v-if="formType === 'income'">
          <slot name="source" :sources="sources" :active="source">
            <view class="rd-section">
              <view class="rd-sec-title">来源</view>
              <view class="rd-grid cols-3">
                <view
                  v-for="s in sources"
                  :key="s.key"
                  class="rd-chip"
                  :class="{ on: source === s.key }"
                  @tap="source = s.key"
                >{{ s.name }}</view>
              </view>
            </view>
          </slot>
        </template>

        <!-- 支出/收入：资金账户 -->
        <template v-if="formType === 'expense' || formType === 'income'">
          <slot name="accounts" :accounts="accounts" :active="accountType">
            <view class="rd-section">
              <view class="rd-sec-title">账户</view>
              <view class="rd-grid cols-2">
                <view
                  v-for="a in accounts"
                  :key="a.key"
                  class="rd-chip"
                  :class="{ on: accountType === a.key }"
                  @tap="accountType = a.key"
                >{{ a.name }}</view>
              </view>
            </view>
          </slot>
        </template>

        <!-- 还款：入账卡 + 资金来源 -->
        <block v-if="formType === 'repayment'">
          <view class="rd-section">
            <view class="rd-sec-title">还款到（信用卡）</view>
            <view class="rd-grid cols-2">
              <view
                v-for="c in cards"
                :key="c.key"
                class="rd-chip"
                :class="{ on: cardType === c.key }"
                @tap="cardType = c.key"
              >{{ c.name }}信用卡</view>
            </view>
          </view>
          <view class="rd-section">
            <view class="rd-sec-title">资金来源</view>
            <view class="rd-grid cols-2">
              <view
                v-for="a in repayAccounts"
                :key="a.key"
                class="rd-chip"
                :class="{ on: sourceAccount === a.key }"
                @tap="sourceAccount = a.key"
              >{{ a.name }}</view>
            </view>
          </view>
        </block>

        <!-- 还愿：愿望金 -->
        <block v-if="formType === 'saving'">
          <view class="rd-section">
            <view class="rd-sec-title">资金来源</view>
            <view class="rd-grid cols-2">
              <view
                v-for="a in accounts"
                :key="a.key"
                class="rd-chip"
                :class="{ on: savingAccount === a.key }"
                @tap="savingAccount = a.key"
              >{{ a.name }}</view>
            </view>
          </view>
          <view class="rd-section">
            <view class="rd-sec-title">目标</view>
            <view v-if="targetList.length" class="rd-grid">
              <view
                v-for="t in targetList"
                :key="t._id"
                class="rd-chip rd-target"
                :class="{ on: targetId === t._id }"
                @tap="selectTarget(t)"
              >
                <text class="rd-target-name">{{ t.name }}</text>
                <text v-if="Number(t.savedCount) > 0" class="rd-badge">{{ t.savedCount }}</text>
              </view>
            </view>
            <view v-else class="rd-empty">暂无愿望，可在下方名称处新建</view>
            <input class="rd-input" v-model="targetName" placeholder="或输入新目标名称" placeholder-class="rd-ph" />
          </view>
        </block>

        <!-- 扩展区域 -->
        <slot name="extra" :form-type="formType" />

        <!-- 日期 -->
        <slot name="date" :date="date">
          <view class="rd-section">
            <view class="rd-sec-title">日期</view>
            <picker mode="date" :value="date" @change="onDateChange" class="rd-picker">
              <view class="rd-input rd-date">{{ date }}</view>
            </picker>
          </view>
        </slot>

        <!-- 备注 -->
        <slot name="note" :note="note">
          <view class="rd-section">
            <view class="rd-sec-title">备注</view>
            <input class="rd-input" v-model="note" placeholder="收款方 / 明细备注（选填）" placeholder-class="rd-ph" />
          </view>
        </slot>
      </scroll-view>

      <!-- 底部按钮 -->
      <slot name="footer" :save-text="editId ? '保存修改' : '保存'" :on-save="onSave" :on-close="onClose">
        <view class="rd-foot">
          <view class="rd-btn cancel" @tap="onClose">取消</view>
          <view class="rd-btn save" @tap="onSave">{{ editId ? '保存修改' : '保存' }}</view>
        </view>
      </slot>
    </view>
  </view>
</template>

<script>
// #ifdef H5
import { store } from '@/h5/store.h5.js'
import { expenseApi, incomeApi, creditApi, wishApi } from '@/h5/api/index.h5.js'
import recognize from '@/h5/ocr/recognize.h5.js'
// #endif
// #ifdef MP
import { store } from '@/mp/store.mp.js'
import { expenseApi, incomeApi, creditApi, wishApi } from '@/mp/api/index.mp.js'
import recognize from '@/mp/ocr/recognize.mp.js'
// #endif

function today() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export default {
  name: 'RecordDialog',
  props: {
    show: { type: Boolean, default: false },
    editItem: { type: Object, default: null },
    wishList: { type: Array, default: () => [] },
    // 显示哪些类型：首页全部 4 个；也可限制
    tabs: { type: Array, default: () => ['expense', 'income', 'repayment', 'saving'] },
    defaultType: { type: String, default: 'expense' },
    presetTargetId: { type: String, default: '' }
  },
  data() {
    return {
      store,
      formType: 'expense',
      amount: '',
      note: '',
      category: 'food',
      accountType: 'wechat',
      source: 'salary',
      date: today(),
      cardType: 'bocom_credit',
      sourceAccount: 'wechat',
      savingAccount: 'wechat',
      targetId: '',
      targetName: '',
      editId: '',
      editKind: '',
      amountFocus: false,
      recognizing: false,
      ocrStage: '📷 识别'
    }
  },
  computed: {
    visibleTabs() {
      const all = [
        { key: 'expense', name: '支出' },
        { key: 'income', name: '收入' },
        { key: 'repayment', name: '还款' },
        { key: 'saving', name: '还愿' }
      ]
      return all.filter((t) => this.tabs.includes(t.key))
    },
    categories() { return this.store.meta.expenseCategories },
    sources() { return this.store.meta.incomeSources },
    accounts() {
      const m = this.store.meta || {}
      return [...(m.accounts || []), ...(m.eWallets || [])]
    },
    cards() { return this.store.meta.creditCards },
    repayAccounts() { return this.accounts },
    targetList() {
      return this.wishList
    }
  },
  watch: {
    show(v) {
      if (v) {
        this.$nextTick(() => { this.resetForm() })
      }
    }
  },
  methods: {
    noop() {},
    ensureValid(list, key) {
      return list.some((x) => x.key === key) ? key : (list[0] ? list[0].key : '')
    },
    resetForm() {
      if (this.editItem) {
        this.fillEdit(this.editItem)
      } else {
        this.formType = this.defaultType
        this.amount = ''
        this.note = ''
        this.category = this.ensureValid(this.categories, 'food')
        this.accountType = this.ensureValid(this.accounts, 'wechat')
        this.source = this.ensureValid(this.sources, 'salary')
        this.date = today()
        this.cardType = this.ensureValid(this.cards, 'bocom_credit')
        this.sourceAccount = this.ensureValid(this.repayAccounts, 'wechat')
        this.savingAccount = this.ensureValid(this.accounts, 'wechat')
        this.targetId = ''
        this.targetName = ''
        if (this.formType === 'saving' && this.presetTargetId) {
          const t = this.targetList.find((x) => x._id === this.presetTargetId)
          if (t) this.selectTarget(t)
        }
        this.editId = ''
        this.editKind = ''
      }
    },
    fillEdit(item) {
      this.editId = item._id
      this.amount = String(item.amount != null ? item.amount : '')
      this.note = item.note || ''
      this.date = item.expenseDate || item.incomeDate || item.payDate || today()
      const kind = item._kind || 'expense'
      this.editKind = kind
      this.formType = kind
      if (kind === 'expense') {
        this.category = this.ensureValid(this.categories, item.category || 'food')
        this.accountType = this.ensureValid(this.accounts, item.accountType || 'wechat')
      } else if (kind === 'income') {
        this.source = this.ensureValid(this.sources, item.source || 'other')
        this.accountType = this.ensureValid(this.accounts, item.accountType || 'wechat')
      } else if (kind === 'repayment') {
        this.cardType = this.ensureValid(this.cards, item.cardType || 'bocom_credit')
        this.sourceAccount = this.ensureValid(this.repayAccounts, item.sourceAccount || 'wechat')
      }
    },
    switchType(k) {
      this.formType = k
      this.amountFocus = false
    },
    selectTarget(t) {
      this.targetId = t._id
      this.targetName = t.name
    },
    onDateChange(e) {
      this.date = e.detail.value
    },
    async chooseImage() {
      if (this.recognizing) return
      this.recognizing = true
      try {
        const data = await recognize.recognizeFromScreenshot({
          onStart: () => { this.ocrStage = '识别截图' },
          onUpload: () => { this.ocrStage = '上传识别中…' },
          onRetry: () => { this.ocrStage = '重试…' }
        })
        if (data.amount) this.amount = data.amount
        if (data.note) this.note = data.note
        if (data.accountType) this.accountType = this.ensureValid(this.accounts, data.accountType)
        if (data.type === 'income') this.formType = 'income'
        if (data.type === 'expense') this.formType = 'expense'
        if (this.formType === 'expense' && data.category) this.category = this.ensureValid(this.categories, data.category)
        uni.showToast({ icon: 'none', title: data.note ? `已识别：${data.note} ¥${data.amount}` : '已识别金额' })
      } catch (e) {
        uni.showToast({ icon: 'none', title: e.message || '识别失败，请手动录入' })
      } finally {
        this.recognizing = false
        this.ocrStage = '📷 识别'
      }
    },
    async onSave() {
      const amt = Number(this.amount)
      if (!amt || amt <= 0) {
        uni.showToast({ icon: 'none', title: '请输入正确金额' })
        return
      }
      const t = this.formType
      try {
        uni.showLoading({ title: '保存中…', mask: true })
        if (t === 'expense') {
          if (!this.category) return uni.showToast({ icon: 'none', title: '请选择分类' })
          const payload = { amount: amt, category: this.category, note: this.note, accountType: this.accountType, expenseDate: this.date }
          if (this.editId) await expenseApi.update(this.editId, payload)
          else await expenseApi.create(payload)
        } else if (t === 'income') {
          const payload = { amount: amt, source: this.source, note: this.note, accountType: this.accountType, incomeDate: this.date }
          if (this.editId) await incomeApi.update(this.editId, payload)
          else await incomeApi.create(payload)
        } else if (t === 'repayment') {
          const payload = { amount: amt, cardType: this.cardType, sourceAccount: this.sourceAccount, payDate: this.date, note: this.note }
          if (this.editId) await creditApi.remove(this.editId).then(() => creditApi.create(payload))
          else await creditApi.create(payload)
        } else if (t === 'saving') {
          const api = wishApi
          const source = this.savingAccount
          if (this.targetId) {
            const target = this.targetList.find((x) => x._id === this.targetId)
            const saved = Number(target ? target.savedAmount : 0) + amt
            const savedCount = Number(target && target.savedCount ? target.savedCount : 0) + 1
            await api.update(this.targetId, { savedAmount: saved, savedCount, sourceAccount: source }, amt)
          } else if (this.targetName.trim()) {
            await api.create({ name: this.targetName.trim(), targetAmount: amt, savedAmount: amt, savedCount: 1, sourceAccount: source }, amt)
          } else {
            uni.hideLoading()
            return uni.showToast({ icon: 'none', title: '请选择或输入目标名称' })
          }
        }
        uni.hideLoading()
        uni.showToast({ icon: 'success', title: '已保存' })
        this.$emit('saved', { type: t })
        this.$emit('close')
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ icon: 'none', title: e.message || '保存失败' })
      }
    },
    onClose() {
      this.$emit('close')
    }
  }
}
</script>

<style lang="scss" scoped>
.rd-mask {
  position: fixed;
  left: 0; top: 0; right: 0; bottom: 0;
  background: rgba(15, 23, 42, 0.55);
  z-index: 999;
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60rpx 24rpx;
}
.rd-card {
  width: 100%;
  max-width: 400px;
  box-sizing: border-box;
  max-height: 82vh;
  background: var(--card, $card);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  border-radius: var(--radius-card, 28rpx);
  box-shadow: var(--shadow-card, none);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.rd-head {
  padding: 24rpx 24rpx 0;
}
.rd-tabs {
  display: flex;
  background: var(--seg-bg, $line);
  border-radius: $radius-pill;
  padding: 6rpx;
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
}
.rd-tab {
  flex: 1;
  text-align: center;
  padding: 16rpx 0;
  font-size: $fs-body;
  color: var(--text-sub, $text-sub);
  border-radius: $radius-pill;
  transition: all 0.2s;
  &.active {
    color: var(--primary-btn-text, #fff);
    font-weight: 700;
    background: var(--primary-btn-bg, $expense);
  }
  &.income.active { background: var(--seg-on-bg, $brand); color: var(--seg-on-text, #fff); }
  &.repayment.active { background: var(--seg-on-bg, $text-sub); color: var(--seg-on-text, #fff); }
  &.saving.active { background: var(--seg-on-bg, $brand); color: var(--seg-on-text, #fff); }
}
.rd-body {
  flex: 1;
  padding: 20rpx 24rpx;
  max-height: 60vh;
}
.rd-amount {
  display: flex;
  align-items: center;
  background: var(--line-soft, $line-soft);
  border-radius: 20rpx;
  padding: $sp-1 $sp-5;
  margin-bottom: $sp-2;
}
.rd-symbol {
  font-size: $fs-card-amount;
  font-weight: 700;
  color: var(--text-main, $text-main);
  margin-right: $sp-2;
}
.rd-amount-input {
  flex: 1;
  height: 96rpx;
  line-height: 96rpx;
  font-size: 56rpx;
  font-weight: 800;
  color: var(--text-main, $text-main);
  text-align: left;
}
.rd-ph {
  color: var(--text-muted, $text-muted);
  font-weight: 400;
}
.rd-ocr {
  flex-shrink: 0;
  background: var(--primary-btn-bg, $expense);
  color: var(--primary-btn-text, #fff);
  font-size: $fs-sub;
  font-weight: 600;
  padding: 14rpx $sp-5;
  border-radius: $radius-pill;
}
.rd-section {
  margin-top: $sp-4;
}
.rd-sec-title {
  font-size: $fs-sub;
  color: var(--text-sub, $text-sub);
  margin-bottom: 14rpx;
  font-weight: 700;
}
.rd-grid {
  display: flex;
  flex-wrap: wrap;
  gap: $sp-3;
}
.rd-chip {
  width: calc((100% - 16rpx * 3) / 4);
  text-align: center;
  padding: 14rpx 0;
  font-size: $fs-sub;
  color: var(--text-sub, $text-sub);
  background: var(--card-soft, $line);
  border: var(--stroke-w, 0rpx) solid var(--stroke, transparent);
  border-radius: var(--radius-chip);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  &.on {
    color: var(--primary-btn-text, #fff);
    background: var(--primary-btn-bg, $expense);
    font-weight: 700;
  }
}
.cols-2 .rd-chip { width: calc((100% - 16rpx) / 2); }
.cols-3 .rd-chip { width: calc((100% - 16rpx * 2) / 3); }
/* 还愿目标选项：只显示名称，已存笔数用右上角小圆点角标 */
.rd-chip.rd-target {
  position: relative;
  overflow: visible;
  padding: 14rpx 16rpx;
}
.rd-target-name {
  display: block;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.rd-badge {
  position: absolute;
  top: -12rpx;
  right: -10rpx;
  min-width: 34rpx;
  height: 34rpx;
  line-height: 34rpx;
  padding: 0 8rpx;
  border-radius: 999rpx;
  background: var(--primary-btn-bg, #3b82f6);
  color: var(--primary-btn-text, #fff);
  font-size: 24rpx;
  font-weight: 800;
  text-align: center;
  box-sizing: border-box;
  box-shadow: 0 4rpx 10rpx rgba(0, 0, 0, 0.16);
}
.theme-b .rd-badge {
  background: #ffc83d;
  color: #2b2b2b;
  border: none;
  line-height: 30rpx;
  box-shadow: none;
}
.rd-input {
  width: 100%;
  box-sizing: border-box;
  height: 80rpx;
  line-height: 80rpx;
  background: var(--line-soft, $line-soft);
  border-radius: var(--radius-chip);
  padding: 0 $sp-5;
  font-size: $fs-body;
  color: var(--text-main, $text-main);
  margin-top: 14rpx;
}
.rd-date {
  color: var(--text-main, $text-main);
}
.rd-empty {
  font-size: $fs-sub;
  color: var(--text-muted, $text-muted);
  padding: 10rpx 0;
}
.rd-foot {
  display: flex;
  gap: $sp-4;
  padding: 20rpx 24rpx 24rpx;
  border-top: 1rpx solid var(--line, $line);
}
.rd-btn {
  flex: 1;
  text-align: center;
  padding: 22rpx 0;
  border-radius: $radius-pill;
  font-size: $fs-action;
  font-weight: 700;
  &.cancel {
    background: var(--line, $line);
    color: var(--text-sub, $text-sub);
  }
  &.save {
    background: var(--primary-btn-bg, $expense);
    color: var(--primary-btn-text, #fff);
  }
}
</style>
