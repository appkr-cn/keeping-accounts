// H5 截图识别封装：经本地中转代理 /api/ocr 调用火山方舟豆包视觉模型（Key 不下发前端）。
// 与小程序端的 utils/recognize.js（云函数 OCR）互相独立，互不影响。

const ACCOUNT_KEYS = ['wechat', 'bank_card', 'bocom_credit', 'cgb_credit']
const VALID_CATS = ['food', 'transport', 'snack', 'daily', 'entertainment', 'medical', 'clothes', 'electronics', 'pet', 'other']

// 选一张图片并读取为 dataURL（base64）
function pickImageDataUrl() {
  return new Promise((resolve, reject) => {
    uni.chooseImage({
      count: 1,
      success: (res) => {
        const src = res.tempFilePaths && res.tempFilePaths[0]
        if (!src) return reject(new Error('未选择图片'))
        // H5 下 tempFilePath 为 blob URL，读取为 dataURL
        fetch(src)
          .then((r) => r.blob())
          .then((blob) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.onerror = () => reject(new Error('图片读取失败'))
            reader.readAsDataURL(blob)
          })
          .catch(() => reject(new Error('图片读取失败')))
      },
      fail: (err) => reject(new Error((err && err.errMsg) || '取消选择'))
    })
  })
}

// 解析方舟返回的 message.content，提取记账字段
function parseContent(txt) {
  let text = String(txt || '').trim()
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) text = fence[1].trim()
  const brace = text.match(/\{[\s\S]*\}/)
  if (!brace) throw new Error('模型未返回有效 JSON')
  const obj = JSON.parse(brace[0])

  let amount = obj.amount != null ? String(obj.amount).replace(/[^\d.]/g, '') : ''
  if (amount) {
    const n = Number(amount)
    amount = !isNaN(n) && n > 0 ? n.toFixed(2) : ''
  }
  const accountType = ACCOUNT_KEYS.includes(obj.accountType) ? obj.accountType : 'wechat'
  const category = VALID_CATS.includes(obj.category) ? obj.category : ''

  return {
    amount: amount || null,
    note: String(obj.note || '').slice(0, 30),
    accountType,
    category,
    type: obj.type === 'income' ? 'income' : 'expense'
  }
}

/**
 * 一键识别：选图 -> 本地中转代理 -> 回填表单
 * @param {object} hooks { onStart, onUpload, onRetry }（H5 兼容旧调用，仅做状态提示）
 * @returns {Promise<object>} { amount, note, accountType, category, type }
 */
async function recognizeFromScreenshot(hooks = {}) {
  const { onStart, onUpload } = hooks
  onStart && onStart()
  const image = await pickImageDataUrl()
  onUpload && onUpload()

  const resp = await fetch('/api/ocr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image })
  })
  const json = await resp.json().catch(() => ({}))
  if (!resp.ok || json.error) throw new Error(json.error || '识别失败，请重试或手动录入')

  const content = (json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content) || ''
  return parseContent(content)
}

export default {
  recognizeFromScreenshot,
  pickImageDataUrl,
  parseContent
}
