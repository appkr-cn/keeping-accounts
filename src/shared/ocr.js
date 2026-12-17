// 截图识别结果解析（H5 / 小程序共用）
export const OCR_ACCOUNT_KEYS = ['wechat', 'bank_card', 'cmb', 'ccb', 'icbc', 'alipay', 'bocom_credit', 'cgb_credit', 'cmb_credit', 'citic_credit', 'pingan_credit']
export const OCR_CATEGORIES = ['food', 'transport', 'snack', 'daily', 'entertainment', 'medical', 'clothes', 'electronics', 'pet', 'other', 'dining', 'rent', 'utility', 'telecom', 'study', 'sport', 'travel', 'gift', 'insurance']

export function parseOcrContent(txt) {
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
  return {
    amount: amount || null,
    note: String(obj.note || '').slice(0, 30),
    accountType: OCR_ACCOUNT_KEYS.includes(obj.accountType) ? obj.accountType : 'wechat',
    category: OCR_CATEGORIES.includes(obj.category) ? obj.category : '',
    type: obj.type === 'income' ? 'income' : 'expense'
  }
}