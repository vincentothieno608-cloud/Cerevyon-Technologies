const express = require('express')
const team = require('../services/companyTeam.service')
const router = express.Router()

const attempts = new Map()
const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS = 5

function rateLimit(req, res, next) {
  const now = Date.now()
  const key = req.ip || 'unknown'
  if (attempts.size > 1000) {
    for (const [ip, timestamps] of attempts) {
      if (timestamps.every((timestamp) => now - timestamp >= WINDOW_MS)) attempts.delete(ip)
    }
  }
  const recent = (attempts.get(key) || []).filter((timestamp) => now - timestamp < WINDOW_MS)
  if (recent.length >= MAX_ATTEMPTS) {
    return res
      .status(429)
      .json({ success: false, message: 'Too many company access attempts. Try again later.' })
  }
  recent.push(now)
  attempts.set(key, recent)
  return next()
}

router.post('/gate', rateLimit, async (req, res, next) => {
  const { code } = req.body || {}
  if (typeof code !== 'string' || !/^\d{18}$/.test(code)) {
    return res
      .status(400)
      .json({ success: false, message: 'Enter the 18-digit company authorization code.' })
  }
  try {
    res.json({ success: true, data: await team.gate(code) })
  } catch (error) {
    next(error)
  }
})

router.post('/bootstrap', rateLimit, async (req, res, next) => {
  const { name, email, code } = req.body || {}
  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    typeof email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof code !== 'string'
  ) {
    return res
      .status(400)
      .json({
        success: false,
        message: 'Enter your name, a valid email address, and the setup code.',
      })
  }
  try {
    res.json({ success: true, data: await team.bootstrap({ name, email, code }) })
  } catch (error) {
    next(error)
  }
})

module.exports = router
