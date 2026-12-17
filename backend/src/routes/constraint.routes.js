const r = require('express').Router()
const c = require('../controllers/constraint.controller')
const auth = require('../middleware/auth')
const requireRole = require('../middleware/requireRole')
r.use(auth, requireRole(['school_admin']))
r.get('/', c.list)
r.post('/', c.upsert)
module.exports = r
