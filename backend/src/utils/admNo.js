module.exports.generateAdmNo = (code, year, seq) =>
  `${code}/${year}/${String(seq).padStart(4, '0')}` // ECS/2026/0001
module.exports.generateStaffId = (seq) => `ECS/STAFF/${String(seq).padStart(3, '0')}`
