// H5 字典仓储：分类 / 账户等可编辑字典持久化到本地 storage（键 account_local_meta）。
// 与小程序云端数据隔离，不读写 account_cache / account_user。
import { defaultMeta, META_GROUPS } from '@/shared/config.js'

const META_KEY = 'account_local_meta'

function read() {
  try {
    const raw = uni.getStorageSync(META_KEY)
    if (raw && typeof raw === 'object') return raw
  } catch (e) {
    // 忽略读取异常，回落到默认值
  }
  return null
}

function write(meta) {
  uni.setStorageSync(META_KEY, meta)
}

// 读取字典：本地缺失的分组用默认值补齐，避免版本升级后缺字段
export function getMeta() {
  const meta = defaultMeta()
  const saved = read()
  if (saved) {
    META_GROUPS.forEach((g) => {
      if (Array.isArray(saved[g.key])) meta[g.key] = saved[g.key]
    })
  }
  return meta
}

export function saveMeta(meta) {
  write(meta)
}

// 更新单个分组，返回最新整份字典
export function saveGroup(key, list) {
  const meta = getMeta()
  meta[key] = list
  write(meta)
  return meta
}

export const metaDb = { getMeta, saveMeta, saveGroup }
