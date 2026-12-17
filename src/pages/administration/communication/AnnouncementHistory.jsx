import React from 'react'
import { duplicateAnnouncement, deleteAnnouncement } from '../../../services/communicationService'
import { useConfirm } from '../../../context/ConfirmContext'
import RecipientManagement from './RecipientManagement'

export default function AnnouncementHistory({ announcements = [], school, onRefresh }) {
  const { confirm } = useConfirm()

  const onDuplicate = async (a) => {
    const ok = await confirm({
      title: 'Duplicate announcement?',
      message: `Duplicate "${a.title}" as a new draft?`,
      confirmLabel: 'Duplicate',
    })
    if (!ok) return
    await duplicateAnnouncement(a)
    onRefresh()
  }

  const onDelete = async (a) => {
    const ok = await confirm({
      title: 'Delete announcement?',
      message: `Delete "${a.title}"? This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    await deleteAnnouncement(a.id)
    onRefresh()
  }

  return (
    <div>
      <h4>History</h4>
      {announcements.map((a) => (
        <div key={a.id} className="announcement-card">
          <strong>{a.title}</strong>{' '}
          <span>
            {a.category} • {a.audience} • {a.status}
          </span>
          <p>{a.message}</p>
          <RecipientManagement announcement={a} school={school} onOpened={onRefresh} />
          <button onClick={() => onDuplicate(a)}>Duplicate</button>{' '}
          <button onClick={() => onDelete(a)}>Delete</button>
        </div>
      ))}
    </div>
  )
}
