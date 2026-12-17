const { normalizeKePhone } = require('./phone')
module.exports.buildWhatsAppText = (schoolName, title, message) =>
  `${schoolName}\n\n*${title}*\n\n${message}\n\n- Powered by CEREVYON TECHNOLOGIES`
module.exports.buildWhatsAppLink = (phone, schoolName, title, message) =>
  `https://wa.me/${normalizeKePhone(phone)}?text=${encodeURIComponent(module.exports.buildWhatsAppText(schoolName, title, message))}`
