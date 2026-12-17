module.exports.isValidPhone = (phone) => String(phone || '').replace(/[^0-9]/g, '').length >= 9
module.exports.teacherHasSubject = (role, subject_ids) =>
  role !== 'Teacher' || (subject_ids && subject_ids.length > 0)
exports.generateCode = () => 'CRV-' + Math.floor(1000 + Math.random() * 9000)
exports.generateInviteToken = () => Math.random().toString(36).slice(2, 12).toUpperCase()
