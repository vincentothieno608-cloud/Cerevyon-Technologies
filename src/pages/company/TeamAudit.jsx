import React, { useEffect, useState } from 'react'
import InviteStaffForm from '../../components/company/InviteStaffForm'
import AuditLog from '../../components/company/AuditLog'
import { useToast } from '../../context/ToastContext'
import {
  getCompanyTeam,
  inviteCompanyStaff,
  resendCompanyInvite,
  revokeCompanyInvite,
  getCompanyAudit,
} from '../../services/companyService'
export default function TeamAudit() {
  const toast = useToast()
  const [team, setTeam] = useState([
    { name: 'Jeff Jared', role: 'Super Admin', status: 'Active' },
    { name: 'Achieng O.', role: 'Support', status: 'Active' },
    { name: 'Kevin M.', role: 'Technical', status: 'Invited' },
  ])
  const [audit, setAudit] = useState([
    { who: 'Cerevyon Staff', what: 'Created Eagle Crest (CRV-1023)', when: '2026-12-06 10:12' },
    { who: 'Cerevyon Staff', what: 'Recorded M-Pesa QK7X9AB2LM', when: '2026-12-01 09:40' },
  ])
  const [showInvite, setShowInvite] = useState(false)
  const addAudit = (what) =>
    setAudit((a) => [
      {
        who: 'Cerevyon Staff',
        what,
        when: new Date().toISOString().slice(0, 16).replace('T', ' '),
      },
      ...a,
    ])
  useEffect(() => {
    getCompanyTeam()
      .then((rows) => {
        if (rows?.length)
          setTeam(
            rows.map((r) => ({
              id: r.id,
              name: r.name || r.email,
              role: r.role,
              status: r.status,
            })),
          )
      })
      .catch(() => {})
    getCompanyAudit()
      .then((rows) => {
        if (rows?.length)
          setAudit(
            rows.map((r) => ({
              who: r.staff_name || 'Cerevyon Staff',
              what: r.action,
              when: r.created_at?.replace('T', ' ').slice(0, 16) || '',
            })),
          )
      })
      .catch(() => {})
  }, [])
  const resend = async (m) => {
    if (!m.id) {
      addAudit(`Resent invite to ${m.name}`)
      toast.success('Invite resent')
      return
    }
    try {
      await resendCompanyInvite(m.id)
      addAudit(`Resent invite to ${m.name}`)
      toast.success('Invite resent')
    } catch (e) {
      toast.error(e.message || 'Could not resend invite')
    }
  }
  const revoke = async (m) => {
    if (!m.id) {
      setTeam(team.filter((x) => x.name !== m.name))
      addAudit(`Revoked invite for ${m.name}`)
      return
    }
    try {
      await revokeCompanyInvite(m.id)
      setTeam(team.filter((x) => x.id !== m.id))
      addAudit(`Revoked invite for ${m.name}`)
    } catch (e) {
      toast.error(e.message || 'Could not revoke invite')
    }
  }
  return (
    <div>
      <div className="flex-between">
        <h2>Team & Audit</h2>
        <button className="btn" onClick={() => setShowInvite(true)}>
          + Invite staff
        </button>
      </div>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {team.map((m, i) => (
              <tr key={m.id || i}>
                <td>{m.name}</td>
                <td>{m.role}</td>
                <td>{m.status}</td>
                <td>
                  {m.status === 'Invited' && (
                    <>
                      <button className="btn ghost small" onClick={() => resend(m)}>
                        Resend
                      </button>{' '}
                      <button className="btn ghost small" onClick={() => revoke(m)}>
                        Revoke
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showInvite && (
        <InviteStaffForm
          onClose={() => setShowInvite(false)}
          onInvite={async (p) => {
            if (team.some((t) => t.name.toLowerCase() === p.name.toLowerCase())) {
              toast.error('Already on team')
              return
            }
            try {
              const invited = await inviteCompanyStaff(p)
              setTeam([
                ...team,
                {
                  id: invited.id,
                  name: invited.name || p.name,
                  email: invited.email || p.email,
                  role: invited.role || p.role,
                  status: invited.status || 'Invited',
                },
              ])
              addAudit(`Invited ${p.name} as ${p.role}`)
              setShowInvite(false)
            } catch (e) {
              toast.error(e.message || 'Could not send invite')
            }
          }}
        />
      )}
      <AuditLog items={audit} />
    </div>
  )
}
