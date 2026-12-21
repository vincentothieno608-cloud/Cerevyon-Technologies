import React from 'react'
import { openWhatsApp, markOpenedInWhatsApp } from '../../../services/communicationService'
export default function RecipientManagement({ announcement, school, onOpened }) {
  const recipients = announcement.announcement_recipients || []
  return (
    <div>
      <p>Recipients: {recipients.length} — Only from your school</p>
      {recipients.slice(0, 5).map((r) => {
        // Board members may only have an email — WhatsApp needs a real phone.
        const hasPhone = String(r.phone || '').replace(/[^0-9]/g, '').length >= 6
        return (
          <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span>
              {r.name} — {r.phone}
              {r.audience === 'board' && ' (board)'}
            </span>
            {hasPhone ? (
              <button
                onClick={() => {
                  openWhatsApp(r.phone, school?.name, announcement.title, announcement.message)
                  markOpenedInWhatsApp(announcement.id).then(onOpened)
                }}
              >
                Open chat
              </button>
            ) : (
              <small>no phone</small>
            )}
          </div>
        )
      })}
      {recipients.length > 5 && <small>+ {recipients.length - 5} more</small>}
    </div>
  )
}
