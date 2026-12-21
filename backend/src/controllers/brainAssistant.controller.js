// Backend/src/controllers/brainAssistant.controller.js
// CEREVYON - CEREVYON AI (platform assistant). Thin controller.
const s = require('../services/brainAssistant.service')

exports.chat = async (req, res, next) => {
  try {
    const body = req.body || {}
    const message = typeof body.message === 'string' ? body.message.trim() : ''
    if (!message) {
      return res.status(400).json({ error: 'Message is required.' })
    }
    if (message.length > 2000) {
      return res.status(400).json({ error: 'Message too long (max 2000 characters).' })
    }
    const history = Array.isArray(body.history) ? body.history : []
    const result = await s.chat({ user: req.user, message, history })
    res.json({ success: true, data: result })
  } catch (e) {
    next(e)
  }
}