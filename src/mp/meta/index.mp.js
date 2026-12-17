// 小程序端字典 API：读写当前用户账本字典，失败时回落默认字典
import { request } from '@/mp/api/client.mp.js'
import { defaultMeta, META_GROUPS } from '@/shared/config.js'

function mergeMeta(raw) {
  const m = raw && typeof raw === 'object' ? raw : {}
  const base = defaultMeta()
  const merged = {}
  META_GROUPS.forEach(({ key }) => {
    merged[key] = Array.isArray(m[key]) && m[key].length ? m[key] : base[key]
  })
  return { ...base, ...merged }
}

export const metaApi = {
  async getMeta() {
    try {
      const r = await request('/api/meta')
      return mergeMeta(r.meta || r)
    } catch (e) {
      return defaultMeta()
    }
  },
  async saveMeta(meta) {
    const base = defaultMeta()
    let latest = null
    for (const { key } of META_GROUPS) {
      const r = await request(`/api/meta/${key}`, { list: (meta && meta[key]) || base[key] }, 'POST')
      latest = r.meta || r
    }
    return mergeMeta(latest || meta || base)
  },
  async saveGroup(key, list) {
    const r = await request(`/api/meta/${key}`, { list }, 'POST')
    return mergeMeta(r.meta || r)
  }
}