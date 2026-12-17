// 小程序端字典占位：本轮不接入云端，返回默认字典。
// 后续如需云端同步，在此扩展云函数读写，页面与弹窗逻辑保持不变。
import { defaultMeta } from '@/shared/config.js'

export const metaApi = {
  getMeta() {
    return Promise.resolve(defaultMeta())
  },
  saveMeta(/* meta */) {
    return Promise.resolve()
  },
  saveGroup(/* key, list */) {
    return Promise.resolve(defaultMeta())
  }
}
