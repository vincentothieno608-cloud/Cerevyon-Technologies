// BoardManagement.jsx — admin side of the Board Portal (Phase 2).
// Pre-register board members by email + share meeting minutes/documents.
import React, { useEffect, useState } from 'react'
import {
  addBoardMember,
  deleteBoardDocument,
  getBoardDocuments,
  getBoardMembers,
  removeBoardMember,
  uploadBoardDocument,
} from '../../../services/boardService'
import { useConfirm } from '../../../context/ConfirmContext'
import { useToast } from '../../../context/ToastContext'
import '../../../styles/announcements.css'

export default function BoardManagement({ school }) {
  const toast = useToast()
  const { confirm } = useConfirm()
  const [members, setMembers] = useState([])
  const [documents, setDocuments] = useState([])
  const [error, setError] = useState('')
  const [memberForm, setMemberForm] = useState({ full_name: '', email: '', phone: '' })
  const [docForm, setDocForm] = useState({ title: '', description: '', file: null })
  const [busy, setBusy] = useState(false)

  const load = async () => {
    try {
      const [m, d] = await Promise.all([getBoardMembers(), getBoardDocuments()])
      setMembers(m)
      setDocuments(d)
      setError('')
    } catch (loadError) {
      setError(loadError.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const submitMember = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await addBoardMember(memberForm)
      toast.success(`${memberForm.full_name} added. They can now sign up with this email.`)
      setMemberForm({ full_name: '', email: '', phone: '' })
      load()
    } catch (addError) {
      toast.error(addError.message)
    } finally {
      setBusy(false)
    }
  }

  const onRemoveMember = async (member) => {
    const ok = await confirm({
      title: 'Remove board member?',
      message: `Remove ${member.full_name} (${member.email})? They will no longer receive future announcements.`,
      confirmLabel: 'Remove',
      danger: true,
    })
    if (!ok) return
    try {
      await removeBoardMember(member.id)
      toast.success('Board member removed.')
      load()
    } catch (removeError) {
      toast.error(removeError.message)
    }
  }

  const submitDocument = async (e) => {
    e.preventDefault()
    if (!docForm.file) return toast.error('Choose a file to upload.')
    setBusy(true)
    try {
      await uploadBoardDocument({
        title: docForm.title,
        description: docForm.description,
        file: docForm.file,
        schoolId: school?.id,
      })
      toast.success('Document shared with board members.')
      setDocForm({ title: '', description: '', file: null })
      load()
    } catch (uploadError) {
      toast.error(uploadError.message)
    } finally {
      setBusy(false)
    }
  }

  const onDeleteDocument = async (doc) => {
    const ok = await confirm({
      title: 'Delete document?',
      message: `Delete "${doc.title}"? Board members will lose access.`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    try {
      await deleteBoardDocument(doc)
      toast.success('Document deleted.')
      load()
    } catch (deleteError) {
      toast.error(deleteError.message)
    }
  }

  return (
    <div className="ann-composer">
      <h3>Board Portal</h3>
      {error && <div className="admin-error">{error}</div>}

      <section>
        <h4>Board members</h4>
        <p className="ann-hint">
          Register a board member with their email. When they create an account with that email and
          sign in, they are taken straight to the Board Portal.
        </p>
        <form onSubmit={submitMember} className="ann-field">
          <input
            required
            type="text"
            placeholder="Full name"
            value={memberForm.full_name}
            onChange={(e) => setMemberForm({ ...memberForm, full_name: e.target.value })}
          />
          <input
            required
            type="email"
            placeholder="Email"
            value={memberForm.email}
            onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
          />
          <input
            type="text"
            placeholder="Phone (optional)"
            value={memberForm.phone}
            onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
          />
          <button className="btn-primary" type="submit" disabled={busy}>
            Add board member
          </button>
        </form>

        {members.length === 0 ? (
          <p className="ann-hint">No board members registered yet.</p>
        ) : (
          <ul className="ann-files-list">
            {members.map((member) => (
              <li key={member.id}>
                <span>
                  {member.full_name} · {member.email}
                  {member.phone ? ` · ${member.phone}` : ''}
                  {member.user_id ? ' · ✅ has account' : ' · ⏳ awaiting sign-up'}
                </span>
                <button type="button" className="ann-remove" onClick={() => onRemoveMember(member)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h4>Meeting minutes &amp; documents</h4>
        <p className="ann-hint">
          Shared with every board member of your school (PDF or images, max 10 MB).
        </p>
        <form onSubmit={submitDocument} className="ann-field">
          <input
            required
            type="text"
            placeholder="Document title (e.g. Minutes — March meeting)"
            value={docForm.title}
            onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
          />
          <input
            type="text"
            placeholder="Short description (optional)"
            value={docForm.description}
            onChange={(e) => setDocForm({ ...docForm, description: e.target.value })}
          />
          <input
            type="file"
            accept=".pdf,image/*"
            onChange={(e) => setDocForm({ ...docForm, file: e.target.files?.[0] || null })}
          />
          <button className="btn-primary" type="submit" disabled={busy}>
            Upload document
          </button>
        </form>

        {documents.length === 0 ? (
          <p className="ann-hint">No documents shared yet.</p>
        ) : (
          <ul className="ann-files-list">
            {documents.map((doc) => (
              <li key={doc.id}>
                <span>
                  {doc.title} · {doc.file_name}
                </span>
                <button type="button" className="ann-remove" onClick={() => onDeleteDocument(doc)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
