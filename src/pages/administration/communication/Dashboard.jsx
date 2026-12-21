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
        Announcements are delivered inside the app with read receipts (Seen count). Publish now or
        schedule for later. WhatsApp remains available as an extra channel from each announcement
        below.
      </p>
      <CreateAnnouncement school={school} onCreated={load} />
      <AnnouncementHistory announcements={announcements} school={school} onRefresh={load} />
    </div>
  )
}
