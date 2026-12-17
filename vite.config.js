import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import fs from 'fs'
import path from 'path'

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
  plugins: [uni()]
})
