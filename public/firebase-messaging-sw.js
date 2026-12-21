/* ============================================================================
   firebase-messaging-sw.js — Phase 3 (FCM push notifications)

   ONE-TIME SETUP: paste your Firebase WEB CONFIG below (the same values you
   put in .env as VITE_FIREBASE_*). Get them from:
   Firebase Console → Project settings → General → Your apps → Web app config.

   Until you fill this in, the service worker stays inert and the app works
   normally without push.
   ========================================================================= */
importScripts('https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js')

const firebaseConfig = {
  apiKey: 'PASTE-YOUR-API-KEY',
  authDomain: 'PASTE-YOUR-PROJECT.firebaseapp.com',
  projectId: 'PASTE-YOUR-PROJECT-ID',
  messagingSenderId: 'PASTE-YOUR-SENDER-ID',
  appId: 'PASTE-YOUR-APP-ID',
}

const isConfigured =
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  !firebaseConfig.apiKey.startsWith('PASTE') &&
  !firebaseConfig.projectId.startsWith('PASTE')

if (isConfigured) {
  firebase.initializeApp(firebaseConfig)
  const messaging = firebase.messaging()

  // Background messages with a notification payload are displayed by FCM
  // automatically. This handler covers the tap: open the announcement.
  self.addEventListener('notificationclick', (event) => {
    event.notification.close()
    const data = event.notification.data || {}
    const target = data.link || '/dashboard'
    const announcementId = data.announcementId || null

    event.waitUntil(
      self.clients.matchClients({ type: 'window' }).then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.focus()
            if (announcementId) {
              client.postMessage({ type: 'open-announcement', announcementId })
            }
            return undefined
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(target)
        return undefined
      }),
    )
  })

  // Data-only messages in the background: show one ourselves.
  messaging.onBackgroundMessage((payload) => {
    const title = payload.notification?.title || payload.data?.title
    if (!title) return
    self.registration.showNotification(title, {
      body: payload.notification?.body || payload.data?.body || '',
      data: payload.data || {},
      tag: payload.data?.announcementId
        ? `announcement-${payload.data.announcementId}`
        : undefined,
    })
  })
}