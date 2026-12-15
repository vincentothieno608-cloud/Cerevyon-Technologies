import { useState } from 'react';
import { FaCalendarWeek, FaPlus } from 'react-icons/fa';

const INITIAL = [];

export default function WeekendTimetable() {
  const [rows, setRows] = useState(INITIAL);
  const [subject, setSubject] = useState('');
  return (
    <div className="tt-card">
      <h3><FaCalendarWeek /> Weekend Timetable</h3>
      <table className="tt-table"><thead><tr><th>Day</th><th>Subject</th><th>Class</th><th>Teacher</th><th>Time</th><th>Room</th></tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}><td>{r.day}</td><td>{r.subject}</td><td>{r.class}</td><td>{r.teacher}</td><td>{r.time}</td><td>{r.room}</td></tr>)}</tbody></table>
      <div className="tt-row-between"><input className="tt-input" value={subject} onChange={e => setSubject(e.target.value)} placeholder="Weekend subject" /><button className="tt-btn" onClick={() => { if (subject) setRows([...rows, { day: 'Saturday', subject, class: '', teacher: '', time: '', room: '' }]); setSubject(''); }}><FaPlus /> Add Weekend Subject</button></div>
    </div>
  );
}