// Backend/src/routes/brainAssistant.routes.js
// CEREVYON - CEREVYON AI routes.
// Mount in server.js: app.use('/api/brain', brainAssistantRoutes)
// Platform-wide assistant: any signed-in user (any role), no school scope.
const express = require('express')
const router = express.Router()
const requireUser = require('../middleware/require-user')
const c = require('../controllers/brainAssistant.controller')

router.use(requireUser)

// POST /api/brain/chat  { message, history? }
router.post('/chat', c.chat)

module.exports = router