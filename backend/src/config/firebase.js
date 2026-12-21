// firebase.js — Firebase Admin initialization for FCM push (Phase 3).
// The service account key NEVER leaves the backend. Two ways to provide it:
//   1. FIREBASE_SERVICE_ACCOUNT_PATH env var (or the default file below)
//   2. FIREBASE_SERVICE_ACCOUNT env var with inline JSON
// If nothing is configured, push is disabled and the rest of the app works.
const fs = require('fs')
const path = require('path')

let cachedMessaging = null
let initialized = false

function loadServiceAccount() {
  const inline = process.env.FIREBASE_SERVICE_ACCOUNT
  if (inline && inline.trim()) {
    try {
      return JSON.parse(inline)
    } catch (err) {
      console.error('[fcm] FIREBASE_SERVICE_ACCOUNT is not valid JSON:', err.message)
      return null
    }
  }
  const filePath =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
    path.join(__dirname, 'firebase-service-account.json')
  if (fs.existsSync(filePath)) {
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'))
    } catch (err) {
      console.error('[fcm] Service account file is not valid JSON:', err.message)
      return null
    }
  }
  return null
}

function getFirebaseMessaging() {
  if (initialized) return cachedMessaging
  initialized = true
  try {
    const admin = require('firebase-admin')
    const serviceAccount = loadServiceAccount()
    if (!serviceAccount) {
      console.warn(
        '[fcm] No Firebase service account configured — push notifications disabled. ' +
          'Set FIREBASE_SERVICE_ACCOUNT_PATH or place firebase-service-account.json in backend/src/config/.',
      )
      return null
    }
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) })
    cachedMessaging = admin.messaging()
    console.log('[fcm] Firebase Admin initialized — push notifications enabled.')
  } catch (err) {
    console.error('[fcm] Firebase Admin init failed:', err.message)
    cachedMessaging = null
  }
  return cachedMessaging
}

module.exports = { getFirebaseMessaging }