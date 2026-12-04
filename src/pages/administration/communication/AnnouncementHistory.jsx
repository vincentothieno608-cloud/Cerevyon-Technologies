import React from 'react';
import { duplicateAnnouncement, deleteAnnouncement } from '../../../services/communicationService';
import RecipientManagement from './RecipientManagement';
export default function AnnouncementHistory({ announcements = [], school, onRefresh }) {
  return (<div><h4>History</h4>{announcements.map(a => (
    <div key={a.id} className="announcement-card"><strong>{a.title}</strong> <span>{a.category} • {a.audience} • {a.status}</span><p>{a.message}</p><RecipientManagement announcement={a} school={school} onOpened={onRefresh} /><button onClick={() => duplicateAnnouncement(a).then(onRefresh)}>Duplicate</button> <button onClick={() => deleteAnnouncement(a.id).then(onRefresh)}>Delete</button></div>
  ))}</div>);
}