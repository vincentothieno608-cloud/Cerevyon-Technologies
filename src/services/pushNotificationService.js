// pushNotificationService.js — FCM web push (Phase 3).
// Registers the service worker, asks for notification permission at a
// sensible moment, and stores the device token in Supabase (device_tokens).
// Everything fails soft: if Firebase is not configured yet, the app works
// normally and push is simply skipped.
import { initializeApp, getApps } from 'firebase/app'
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging'
import { supabase } from './supabaseClient'

// These are PUBLIC Firebase web config values — safe in the browser.
// The secret service-account key lives only on the backend.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || ''

export const isPushConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && vapidKey,
)

const DISMISS_KEY = 'cerevyon-push-dismissed'

function getApp() {
  if (!isPushConfigured) return null
  return getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
}

export function pushPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

export function wasPushDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

export function dismissPushPrompt() {
  try {
    localStorage.setItem(DISMISS_KEY, '1')
  } catch {
    // storage unavailable — prompt may show again, harmless
  }
}

/**
 * Ask for notification permission and register this device's FCM token.
 * Returns the permission result ('granted' | 'denied' | 'default' | 'unsupported').
 */
export async function requestPushPermission() {
  if (!isPushConfigured) return 'unsupported'
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  const permission = await Notification.requestPermission()
  if (permission === 'granted') {
    await registerPushToken().catch((err) =>
      console.warn('[push] token registration failed:', err?.message),
    )
  }
  return permission
}

/**
 * Register (or refresh) the FCM token for the signed-in user.
 * No-op when push is not configured or permission is not granted.
 */
export async function registerPushToken() {
  if (!isPushConfigured) return null
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return null
  try {
    if (!(await isSupported())) return null
    const app = getApp()
    if (!app) return null
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js')
    const messaging = getMessaging(app)
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    })
    if (!token) return null
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return null
    const { error } = await supabase.from('device_tokens').upsert(
      {
        user_id: user.id,
        token,
        platform: 'web',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,token' },
    )
    if (error) console.warn('[push] token save failed:', error.message)
    return token
  } catch (err) {
    console.warn('[push] token registration failed:', err?.message)
    return null
  }
}

/**
 * Foreground messages are not auto-displayed by the browser; the feed updates
 * live via Supabase Realtime anyway. This listener only opens the announcement
 * when a foreground push carries one. Returns an unsubscribe function.
 */
export function listenForPushMessages(onAnnouncement) {
  if (!isPushConfigured) return () => {}
  let cancelled = false
  let unsubscribe = () => {}
  ;(async () => {
    try {
      if (!(await isSupported())) return
      const app = getApp()
      if (!app || cancelled) return
      const messaging = getMessaging(app)
      unsubscribe = onMessage(messaging, (payload) => {
        const announcementId = payload?.data?.announcementId
        if (announcementId && onAnnouncement) onAnnouncement(String(announcementId))
      })
    } catch {
      // push unavailable — ignore
    }
  })()
  return () => {
    cancelled = true
    try {
      unsubscribe()
    } catch {
      // ignore
    }
  }
}
