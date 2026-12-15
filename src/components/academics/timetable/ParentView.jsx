import { useState } from 'react';
import { FaEye } from 'react-icons/fa';

export default function ParentView() {
  const [adm, setAdm] = useState('');
  const [learner] = useState({ name: '', class: '' });
  return (
    <div className="tt-card">
      <h3><FaEye /> Parent View — Read Only, No Edit Buttons</h3>
      <label>Admission Number</label><input className="tt-input" value={adm} onChange={e => setAdm(e.target.value)} placeholder="Admission number" />
      <p><b>Learner:</b> {learner.name} • <b>Class:</b> {learner.class}</p>
      <table className="tt-table"><thead><tr><th>Day</th><th>L1</th><th>L2</th><th>L3</th><th>L4</th><th>L5</th><th>L6</th><th>L7</th><th>L8</th></tr></thead>
      <tbody></tbody></table>
      <p className="tt-info">Parents see only their child's class timetable. No teacher codes, no admin actions.</p>
    </div>
  );
}