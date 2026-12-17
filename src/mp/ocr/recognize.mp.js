// 小程序截图识别：微信走云存储 + accounting 云函数 OCR；抖音等无云端走 HTTP /api/ocr
import { MP_HTTP_BASE } from '@/shared/config.js'
import { getPlatformApi, hasCloud } from '@/mp/platform.mp.js'
import { parseOcrContent } from '@/shared/ocr.js'
import { request } from '@/mp/api/client.mp.js'

function chooseAndCompress() {
  return new Promise((resolve, reject) => {
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const src = (res.tempFilePaths && res.tempFilePaths[0]) || ''
        if (!src) return reject(new Error('未选择图片'))
        const size = (res.tempFiles && res.tempFiles[0] && res.tempFiles[0].size) || 0
        resolve({ tempFilePath: src, size })
      },
      fail: (err) => reject(new Error((err && err.errMsg) || '取消选择'))
    })
  })
}

function uploadOcrImage(tempFilePath) {
  const api = getPlatformApi()
  const ext = (tempFilePath.match(/\.(\w+)(?:\?|$)/) || [, 'jpg'])[1].toLowerCase()
  const cloudPath = `ocr/${Date.now()}-${Math.floor(Math.random() * 1e6)}.${ext === 'png' ? 'png' : 'jpg'}`
  return new Promise((resolve, reject) => {
    api.cloud.uploadFile({
      cloudPath,
      filePath: tempFilePath,
      success: (res) => resolve(res.fileID),
      fail: (err) => reject(new Error((err && err.errMsg) || '图片上传失败'))
    })
  })
}

function readFileBase64(filePath) {
  const api = getPlatformApi()
  return new Promise((resolve, reject) => {
    if (!api.getFileSystemManager) return reject(new Error('当前平台不支持截图识别'))
    api.getFileSystemManager().readFile({
      filePath,
      encoding: 'base64',
      success: (res) => resolve(res.data),
      fail: () => reject(new Error('图片读取失败'))
    })
  })
}

async function recognizeByHttp(tempFilePath) {
  if (!MP_HTTP_BASE) throw new Error('当前平台暂未配置识别服务')
  const base64 = await readFileBase64(tempFilePath)
  const image = 'data:image/jpeg;base64,' + base64
  return new Promise((resolve, reject) => {
    uni.request({
      url: MP_HTTP_BASE.replace(/\/$/, '') + '/api/ocr',
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      data: { image },
      success: (res) => {
        const json = res.data || {}
        if (res.statusCode < 200 || res.statusCode >= 300 || json.error) {
          return reject(new Error(json.error || '识别失败，请重试或手动录入'))
        }
        const content = (json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content) || ''
        try { resolve(parseOcrContent(content)) } catch (e) { reject(e) }
      },
      fail: () => reject(new Error('网络错误，请稍后重试'))
    })
  })
}

async function callOcrFunction(fileID) {
  const r = await request('/api/ocr', { fileID }, 'POST')
  return r.data || r
}

async function recognizeFromScreenshot(hooks = {}) {
  const { onStart, onUpload, onRetry } = hooks
  onStart && onStart()
  const { tempFilePath } = await chooseAndCompress()
  onUpload && onUpload()
  if (!hasCloud()) return recognizeByHttp(tempFilePath)
  const fileID = await uploadOcrImage(tempFilePath)
  try {
    return await callOcrFunction(fileID)
  } catch (e) {
    onRetry && onRetry()
    await new Promise((r) => setTimeout(r, 600))
    return await callOcrFunction(fileID)
  }
}

export default { recognizeFromScreenshot, chooseAndCompress, uploadOcrImage, callOcrFunction }