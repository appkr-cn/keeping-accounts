import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import fs from 'fs'
import path from 'path'

// 编译后把根目录 cloudfunctions 同步到 dist（CLI 编译默认不拷贝云函数）
function syncCloudFunctions() {
  return {
    name: 'sync-cloud-functions',
    closeBundle() {
      const targets = [
        path.resolve(__dirname, 'dist/dev/mp-weixin/cloudfunctions'),
        path.resolve(__dirname, 'dist/build/mp-weixin/cloudfunctions')
      ]
      const srcDir = path.resolve(__dirname, 'cloudfunctions')
      if (!fs.existsSync(srcDir)) return
      const copy = (s, d) => {
        if (!fs.existsSync(s)) return
        fs.mkdirSync(d, { recursive: true })
        fs.readdirSync(s).forEach((name) => {
          if (name === 'node_modules') return
          const sp = path.join(s, name)
          const dp = path.join(d, name)
          if (fs.statSync(sp).isDirectory()) copy(sp, dp)
          else fs.copyFileSync(sp, dp)
        })
      }
      targets.forEach((t) => {
        if (fs.existsSync(path.dirname(t))) copy(srcDir, t)
      })
    }
  }
}

// 开发态：把 /api 转发到本地后端（npm run server:dev，默认 3102）；生产态由后端 express 直接托管 H5 产物。
const BACKEND_TARGET = process.env.BACKEND_TARGET || 'http://127.0.0.1:3102'

// 包版本号唯一数据源：根 package.json，构建时注入为常量供页面展示
const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8'))

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  server: {
    port: 5102,
    host: true,
    proxy: {
      '/api': {
        target: BACKEND_TARGET,
        changeOrigin: true
      }
    }
  },
  plugins: [uni(), syncCloudFunctions()]
})
