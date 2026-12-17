import React, { useEffect, useState } from 'react'
import { getAnnouncements } from '../../../services/communicationService'
import CreateAnnouncement from './CreateAnnouncement'
import AnnouncementHistory from './AnnouncementHistory'
export default function CommunicationDashboard({ school }) {
  const [announcements, setAnnouncements] = useState([])
  const load = async () => setAnnouncements(await getAnnouncements())
  useEffect(() => {
    load()
  }, [])
  return (
    <div>
      <h3>Communication — Inside Administration</h3>
      <p className="hint">
        WhatsApp is click-to-chat only. Admin must press Send in WhatsApp. Status is Draft / Opened
        in WhatsApp — never claim delivery.
      </p>
      <CreateAnnouncement school={school} onCreated={load} />
      <AnnouncementHistory announcements={announcements} school={school} onRefresh={load} />
    </div>
  )
}
