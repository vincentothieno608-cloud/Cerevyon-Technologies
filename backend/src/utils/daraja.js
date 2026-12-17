exports.isValidMpesaCode = (c) =>
  /^[A-Z0-9]{10}$/.test(
    String(c || '')
      .trim()
      .toUpperCase(),
  )
exports.normalizePhone = (phone) => {
  let p = String(phone || '').replace(/[^0-9]/g, '')
  if (p.startsWith('0')) p = '254' + p.slice(1)
  if (p.length === 9) p = '254' + p
  return p
}
exports.buildStkPayload = ({ phone, amount, reference }) => ({
  BusinessShortCode: process.env.DARAJA_SHORTCODE,
  Amount: amount,
  PartyA: exports.normalizePhone(phone),
  PartyB: process.env.DARAJA_SHORTCODE,
  PhoneNumber: exports.normalizePhone(phone),
  CallBackURL: process.env.DARAJA_CALLBACK_URL,
  AccountReference: reference || 'CEREVYON',
  TransactionDesc: 'Cerevyon payment',
})
