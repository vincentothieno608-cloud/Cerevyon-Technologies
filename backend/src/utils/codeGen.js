const { randomBytes } = require('node:crypto')
exports.generateCode = () => 'CRV-' + randomBytes(4).toString('hex').toUpperCase()
exports.generateInviteToken = () => Math.random().toString(36).slice(2, 12).toUpperCase()
