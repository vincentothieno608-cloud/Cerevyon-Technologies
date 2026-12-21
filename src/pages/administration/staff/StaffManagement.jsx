import React, { useEffect, useState } from 'react'
import { FaPlus } from 'react-icons/fa'
import {
  getStaff,
  registerStaff,
  getSubjects,
  getAssignments,
  createAssignment,
  deleteAssignment,
  getClasses,
  getStreams,
} from '../../../services/administrationService'
import { useToast } from '../../../context/ToastContext'
import { useConfirm } from '../../../context/ConfirmContext'
import AdminTable from '../../../components/administration/AdminTable'
export default function StaffManagement() {
  const [staff, setStaff] = useState([])
  const [subjects, setSubjects] = useState([])
  const [assignments, setAssignments] = useState([])
  const [classes, setClasses] = useState([])
  const [streams, setStreams] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    full_name: '',
    category: 'teaching',
    role: 'Teacher',
    job_title: '',
    phone: '',
    email: '',
    subject_ids: [],
  })
  const [assign, setAssign] = useState({
    staff_id: '',
    subject_id: '',
    class_id: '',
    stream_id: '',
  })
  const load = async () => {
    setStaff(await getStaff())
    setSubjects(await getSubjects())
    setAssignments(await getAssignments())
    setClasses(await getClasses())
    setStreams(await getStreams())
  }
  useEffect(() => {
    load()
  }, [])
  const toast = useToast()
  const { confirm } = useConfirm()

  const submitStaff = async (e) => {
    e.preventDefault()
    setFormError('')
    if (form.category === 'teaching' && form.role === 'Teacher' && !form.subject_ids.length) {
      setFormError('A teacher must have at least one subject')
      return
    }
    try {
      const r = await registerStaff(form)
      toast.success(`Staff registered: ${r.staff_id}`)
      setShowForm(false)
      load()
    } catch (err) {
      setFormError(err.message)
    }
  }
  const submitAssign = async (e) => {
    e.preventDefault()
    try {
      await createAssignment(assign, assignments)
      toast.success('Assigned')
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }
  return (
    <div>
      <button className="btn-primary" onClick={() => setShowForm(true)}>
        <FaPlus /> Add Staff
      </button>
      <AdminTable
        columns={[
          { key: 'staff_id', label: 'Staff ID' },
          { key: 'full_name', label: 'Name' },
          { key: 'role', label: 'Role' },
          {
            key: 'subject',
            label: 'Subject',
            render: (r) => r.staff_subjects?.map((s) => s.subjects?.name).join(', ') || '-',
          },
          { key: 'phone', label: 'Phone' },
          { key: 'status', label: 'Status' },
        ]}
        data={staff}
        emptyText="No staff yet."
      />
      <h3>Teaching Assignments — Only Teachers & Deputies</h3>
      <form className="assign-form" onSubmit={submitAssign}>
        <select
          required
          value={assign.staff_id}
          onChange={(e) => setAssign({ ...assign, staff_id: e.target.value })}
        >
          <option value="">Pick Teacher / Deputy</option>
          {staff
            .filter((s) => ['Teacher', 'Deputy'].includes(s.role))
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name} ({s.role})
              </option>
            ))}
        </select>
        <select
          required
          value={assign.subject_id}
          onChange={(e) => setAssign({ ...assign, subject_id: e.target.value })}
        >
          <option value="">Subject</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          required
          value={assign.class_id}
          onChange={(e) => setAssign({ ...assign, class_id: e.target.value, stream_id: '' })}
        >
          <option value="">Class</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          required
          value={assign.stream_id}
          onChange={(e) => setAssign({ ...assign, stream_id: e.target.value })}
        >
          <option value="">Stream (depends on Class)</option>
          {streams.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button className="btn-primary" type="submit">
          Assign
        </button>
      </form>
      <AdminTable
        columns={[
          { key: 'teacher', label: 'Teacher', render: (r) => r.staff?.full_name },
          { key: 'subject', label: 'Subject', render: (r) => r.subjects?.name },
          { key: 'class', label: 'Class', render: (r) => r.classes?.name },
          { key: 'stream', label: 'Stream', render: (r) => r.streams?.name },
          {
            key: 'action',
            label: 'Action',
            render: (r) => (
              <button
                onClick={async () => {
                  const ok = await confirm({
                    title: 'Remove assignment?',
                    message: 'Remove this teaching assignment?',
                    confirmLabel: 'Remove',
                    danger: true,
                  })
                  if (!ok) return
                  await deleteAssignment(r.id)
                  load()
                }}
              >
                Remove
              </button>
            ),
          },
        ]}
        data={assignments}
        emptyText="No assignments yet."
      />
      {showForm && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={submitStaff}>
            <h3>Add Staff</h3>
            {formError && <div className="admin-error">{formError}</div>}
            <input
              required
              placeholder="Full Name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="teaching">Teaching staff</option>
              <option value="non-teaching">Non-teaching staff</option>
            </select>
            {form.category === 'teaching' ? (
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option>Teacher</option>
                <option>Deputy</option>
                <option>Principal</option>
                <option>Bursar</option>
                <option>Librarian</option>
              </select>
            ) : (
              <input
                required
                placeholder="Job title / area of work (e.g. Driver, Cook, Security)"
                value={form.job_title}
                onChange={(e) => setForm({ ...form, job_title: e.target.value })}
              />
            )}
            <input
              required
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <input
              placeholder="Email (needed for their staff portal login)"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {form.category === 'teaching' && (
              <>
                <label>Subject(s) — Teacher must have at least 1</label>
                <select
                  multiple
                  value={form.subject_ids}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      subject_ids: Array.from(e.target.selectedOptions, (o) => o.value),
                    })
                  }
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </>
            )}
            <div className="modal-actions">
              <button type="button" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button className="btn-primary" type="submit">
                Add Staff
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
