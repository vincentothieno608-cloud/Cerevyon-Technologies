module.exports.normalizeKePhone = (phone) => {
  let p = String(phone || '').replace(/[^0-9]/g, '')
  if (p.startsWith('0')) p = '254' + p.slice(1)
  if (p.startsWith('+254')) p = p.slice(1)
  if (p.length === 9) p = '254' + p
  return p
}
