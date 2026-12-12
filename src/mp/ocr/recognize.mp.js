/**
 * 记一笔 - 支付截图识别（豆包视觉大模型，走微信云开发 accounting 云函数）
 *
 * 链路：选图 -> 前端压缩（双保险，降低云函数 3 秒超时风险）
 *       -> 上传云存储 -> 调用 accounting 云函数 /api/ocr -> 回填表单
 *
 * 云函数返回：
 *   { ok: true, data: { provider, amount, note, accountType, category, type } }
 *
 * 字段：
 *   amount      金额字符串，如 "13.02"
 *   note        商户/商品名，如 "亿源超市"
 *   accountType wechat | bank_card | bocom_credit | cgb_credit
 *   category    food | transport | snack | daily | entertainment |
 *               medical | clothes | electronics | pet | other
 *   type        expense | income
 */

// 云函数名（与云开发控制台一致）
const FN_NAME = 'accounting'
// 云存储临时目录
const OCR_DIR = 'ocr'

/**
 * 调用微信能力（兼容 uni-app 编译到微信小程序时直接用 wx）
 */
function getWx() {
  // eslint-disable-next-line no-undef
  return typeof wx !== 'undefined' ? wx : uni
}

/**
 * 选一张图片并压缩到 750 宽以内（前端第一道压缩，云函数内还会再压到 600）
 * @returns {Promise<{ tempFilePath: string, size: number }>}
 */
function chooseAndCompress() {
  const wxapi = getWx()
  return new Promise((resolve, reject) => {
    wxapi.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0]
        if (!file) return reject(new Error('未选择图片'))
        const src = file.tempFilePath
        // 优先用 wx.compressImage；不支持或失败时直接用原图（云函数 sharp 兜底）
        if (wxapi.compressImage) {
          wxapi.compressImage({
            src,
            quality: 70,
            compressedWidth: 750,
            success: (c) => resolve({ tempFilePath: c.tempFilePath, size: c.size || file.size }),
            fail: () => resolve({ tempFilePath: src, size: file.size }),
          })
        } else {
          resolve({ tempFilePath: src, size: file.size })
        }
      },
      fail: (err) => reject(new Error(err.errMsg || '取消选择')),
    })
  })
}

/**
 * 上传图片到云存储
 * @param {string} tempFilePath
 * @returns {Promise<string>} fileID
 */
function uploadOcrImage(tempFilePath) {
  const wxapi = getWx()
  const ext = (tempFilePath.match(/\.(\w+)(?:\?|$)/) || [, 'jpg'])[1].toLowerCase()
  const cloudPath = `${OCR_DIR}/${Date.now()}-${Math.floor(Math.random() * 1e6)}.${ext === 'png' ? 'png' : 'jpg'}`
  return new Promise((resolve, reject) => {
    wxapi.cloud.uploadFile({
      cloudPath,
      filePath: tempFilePath,
      success: (res) => resolve(res.fileID),
      fail: (err) => reject(new Error(err.errMsg || '图片上传失败')),
    })
  })
}

/**
 * 调用 accounting 云函数识别截图
 * @param {string} fileID
 * @returns {Promise<object>} 识别结果
 */
function callOcrFunction(fileID) {
  const wxapi = getWx()
  return new Promise((resolve, reject) => {
    wxapi.cloud.callFunction({
      name: FN_NAME,
      data: { path: '/api/ocr', body: { fileID } },
      success: (res) => {
        const result = res.result || {}
        if (result.ok && result.data) return resolve(result.data)
        reject(new Error(result.error || '识别失败，请重试或手动录入'))
      },
      fail: (err) => reject(new Error(err.errMsg || '云函数调用失败')),
    })
  })
}

/**
 * 一键识别：选图 → 压缩 → 上传 → 豆包识别
 * 失败时内部做一次重试（应对冷启动/网络抖动）
 * @param {object} hooks { onStart, onUpload, onRetry, onError }
 * @returns {Promise<object>} { amount, note, accountType, category, type, provider }
 */
async function recognizeFromScreenshot(hooks = {}) {
  const { onStart, onUpload, onRetry } = hooks
  onStart && onStart()
  const { tempFilePath } = await chooseAndCompress()
  onUpload && onUpload()
  const fileID = await uploadOcrImage(tempFilePath)

  const run = () => callOcrFunction(fileID)
  try {
    return await run()
  } catch (e) {
    // 云函数冷启动偶发超时，重试一次
    onRetry && onRetry()
    await new Promise((r) => setTimeout(r, 600))
    return await run()
  }
}

export default {
  recognizeFromScreenshot,
  chooseAndCompress,
  uploadOcrImage,
  callOcrFunction,
}
