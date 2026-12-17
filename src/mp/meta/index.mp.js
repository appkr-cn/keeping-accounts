// 小程序端字典 API：读写云端 users.meta，失败时回落默认字典
import { request } from '@/mp/api/client.mp.js'
import { defaultMeta, META_GROUPS } from '@/shared/config.js'

export const metaApi = {
  async getMeta() {
    try {
      const r = await request('/api/meta')
      const m = r.meta || {}
      const base = defaultMeta()
      const merged = {}
      META_GROUPS.forEach(({ key }) => {
        merged[key] = Array.isArray(m[key]) && m[key].length ? m[key] : base[key]
      })
      return { ...base, ...merged }
    } catch (e) {
      return defaultMeta()
    }
  },
  async saveMeta(meta) {
    const base = defaultMeta()
    const out = {}
    for (const { key } of META_GROUPS) {
      const r = await request(`/api/meta/${key}`, { list: (meta && meta[key]) || base[key] }, 'POST')
      if (r.meta) out.meta = r.meta
    }
    return out.meta || meta || base
  },
  async saveGroup(key, list) {
    const r = await request(`/api/meta/${key}`, { list }, 'POST')
    return r.meta || defaultMeta()
  }
}