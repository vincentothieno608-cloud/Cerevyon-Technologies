// NotificationPrompt.jsx — one-time banner asking recipients to turn on
// announcement notifications. Shown only when push is configured, permission
// is still 'default', and the user hasn't dismissed it.
import React, { useEffect, useState } from 'react'
import { FiBell } from 'react-icons/fi'
import {
  dismissPushPrompt,
  isPushConfigured,
  pushPermission,
  registerPushToken,
  requestPushPermission,
  wasPushDismissed,
} from '../services/pushNotificationService'
import { useToast } from '../context/ToastContext'
import '../styles/announcements.css'

export default function NotificationPrompt() {
  const toast = useToast()
  const [visible, setVisible] = useState(
    () => isPushConfigured && pushPermission() === 'default' && !wasPushDismissed(),
  )
  const [busy, setBusy] = useState(false)

  // Silent registration: permission may already be granted from an earlier
  // session (the browser remembers it), in which case no prompt is shown —
  // but the device token still needs to be (re)registered.
  useEffect(() => {
    if (isPushConfigured && pushPermission() === 'granted') {
      registerPushToken().catch(() => {})
    }
  }, [])

  if (!visible) return null

  async function handleEnable() {
    setBusy(true)
    try {
      const permission = await requestPushPermission()
      if (permission === 'granted') {
        toast.success('Notifications are on. School announcements will reach your device.')
      } else if (permission === 'denied') {
        toast.info('Notifications are blocked. You can enable them in your browser settings.')
      }
    } finally {
      dismissPushPrompt()
      setVisible(false)
      setBusy(false)
    }
  }

  function handleNotNow() {
    dismissPushPrompt()
    setVisible(false)
  }

  return (
    <div className="ann-prompt" role="region" aria-label="Notification settings">
      <div className="ann-prompt-copy">
        <FiBell aria-hidden />
        <div>
          <strong>Get announcements on this device?</strong>
          <p>Receive school announcements even when the app is closed.</p>
        </div>
      </div>
      <div className="ann-prompt-actions">
        <button type="button" className="btn-primary" onClick={handleEnable} disabled={busy}>
          {busy ? 'Working...' : 'Turn on'}
        </button>
        <button type="button" onClick={handleNotNow} disabled={busy}>
          Not now
        </button>
      </div>
    </div>
  )
}
