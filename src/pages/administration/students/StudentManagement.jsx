import React, { useEffect, useState } from 'react'
import { FaPlus, FaFileImport, FaFileExport } from 'react-icons/fa'
import { getStudents, registerStudent, getStreams } from '../../../services/administrationService'
import AdminTable from '../../../components/administration/AdminTable'
import { useToast } from '../../../context/ToastContext'
export default function StudentManagement() {
  const toast = useToast()
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [grade, setGrade] = useState('')
  const [stream, setStream] = useState('')
  const [pathway, setPathway] = useState('')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    full_name: '',
    grade: '10',
    stream: 'East',
    pathway: 'STEM',
    parent_name: '',
    relationship: 'Mother',
    parent_phone: '',
  })
  const [streams, setStreams] = useState([])
  const load = async () => {
    const { data } = await getStudents({ search, grade, stream, pathway, page })
    setStudents(data)
    setStreams(await getStreams())
  }
  useEffect(() => {
    load()
  }, [search, grade, stream, pathway, page])
  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (form.parent_phone.replace(/[^0-9]/g, '').length < 9) {
      setFormError('Parent phone must be at least 9 digits')
      return
    }
    try {
      const res = await registerStudent(form)
      toast.success(`Student registered: ${res.adm_no}`)
      setShowForm(false)
      load()
    } catch (err) {
      setFormError(err.message)
    }
  }
  return (
    <div>
      <div className="admin-toolbar">
        <input
          placeholder="Search name or Adm No"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
        <select value={grade} onChange={(e) => setGrade(e.target.value)}>
          <option value="">All Grades</option>
          <option>10</option>
          <option>11</option>
          <option>12</option>
        </select>
        <select value={stream} onChange={(e) => setStream(e.target.value)}>
          <option value="">All Streams</option>
          {streams.map((s) => (
            <option key={s.id}>{s.name}</option>
          ))}
        </select>
        <select value={pathway} onChange={(e) => setPathway(e.target.value)}>
          <option value="">All Pathways</option>
          <option>STEM</option>
          <option>Social Sciences</option>
          <option>Arts & Sports Science</option>
        </select>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <FaPlus /> Add Student
        </button>
        <button className="btn-ghost">
          <FaFileImport /> Import
        </button>
        <button className="btn-ghost">
          <FaFileExport /> Export
        </button>
      </div>
      <AdminTable
        columns={[
          { key: 'adm_no', label: 'Adm No' },
          { key: 'full_name', label: 'Name' },
          { key: 'grade', label: 'Grade', render: (r) => r.classes?.grade },
          { key: 'stream', label: 'Stream', render: (r) => r.streams?.name },
          { key: 'pathway', label: 'Pathway' },
          {
            key: 'parent',
            label: 'Parent',
            render: (r) => r.student_parents?.[0]?.parents?.full_name || '-',
          },
          { key: 'status', label: 'Status' },
        ]}
        data={students}
        emptyText="No students yet. Add your first student."
      />
      <div className="pagination">
        <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
          Prev
        </button>
        <span>
          Showing {(page - 1) * 8 + 1}-{Math.min(page * 8, (page - 1) * 8 + students.length)} • Page{' '}
          {page} • 8 per page
        </span>
        <button disabled={students.length < 8} onClick={() => setPage((p) => p + 1)}>
          Next
        </button>
      </div>
      {showForm && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={submit}>
            <h3>Register Student</h3>
            {formError && <div className="admin-error">{formError}</div>}
            <input
              required
              placeholder="Full Name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
            <label>Class (Grade)</label>
            <select
              value={form.grade}
              onChange={(e) => setForm({ ...form, grade: e.target.value })}
            >
              <option>10</option>
              <option>11</option>
              <option>12</option>
            </select>
            <label>Stream</label>
            <select
              value={form.stream}
              onChange={(e) => setForm({ ...form, stream: e.target.value })}
            >
              {streams.map((s) => (
                <option key={s.id}>{s.name}</option>
              ))}
            </select>
            <label>Pathway</label>
            <select
              value={form.pathway}
              onChange={(e) => setForm({ ...form, pathway: e.target.value })}
            >
              <option>STEM</option>
              <option>Social Sciences</option>
              <option>Arts & Sports Science</option>
            </select>
            <input
              required
              placeholder="Parent / Guardian Name"
              value={form.parent_name}
              onChange={(e) => setForm({ ...form, parent_name: e.target.value })}
            />
            <select
              value={form.relationship}
              onChange={(e) => setForm({ ...form, relationship: e.target.value })}
            >
              <option>Mother</option>
              <option>Father</option>
              <option>Guardian</option>
            </select>
            <input
              required
              placeholder="Parent Phone (at least 9 digits)"
              value={form.parent_phone}
              onChange={(e) => setForm({ ...form, parent_phone: e.target.value })}
            />
            <p className="hint">
              Admission numbers are generated automatically from school records.
            </p>
            <div className="modal-actions">
              <button type="button" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button className="btn-primary" type="submit">
                Register Student
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
