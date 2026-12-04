import React, { useState } from 'react';
import { updateSchool } from '../../../services/administrationService';
export default function SchoolManagement({ school }) {
  const [form, setForm] = useState({ name: school?.name || '', county: school?.county || '', motto: school?.motto || '', phone: school?.phone || '', email: school?.email || '', address: school?.address || '' });
  if (school?.role !== 'Major Admin') return <div className="admin-error">Only Major Admin can edit School Management.</div>;
  const save = async (e) => { e.preventDefault(); await updateSchool(school.id, form); alert('School saved'); };
  return (
    <form className="modal" onSubmit={save} style={{ position: 'static', transform: 'none' }}>
      <h3>School Management — Major Admin Only</h3>
      <label>School Name</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
      <label>School Code — Shown, NEVER editable</label><input value={school?.code || ''} disabled style={{ background: '#e5e7eb', color: '#6b7280' }} /><small>Never editable — admission numbers depend on it</small>
      <label>County</label><input value={form.county} onChange={e => setForm({ ...form, county: e.target.value })} />
      <label>Motto</label><input value={form.motto} onChange={e => setForm({ ...form, motto: e.target.value })} />
      <label>Phone</label><input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
      <label>Email</label><input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
      <label>Address</label><input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
      <label>Badge</label><div style={{ background: '#f0fdf4', border: '1px dashed #16a34a', padding: 16, textAlign: 'center', borderRadius: 8 }}>Badge preview — upload not available in preview</div>
      <button className="btn-primary" type="submit">Save School</button>
    </form>
  );
}