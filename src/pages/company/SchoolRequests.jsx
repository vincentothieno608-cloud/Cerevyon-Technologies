import React, { useEffect, useState } from 'react'
import RequestDemoForm from '../../components/company/RequestDemoForm'
import { getRequests, approveRequest, declineRequest } from '../../services/companyService'
import { useToast } from '../../context/ToastContext'
export default function SchoolRequests() {
  const toast = useToast()
  const [reqs, setReqs] = useState([])
  const load = () =>
    getRequests()
      .then(setReqs)
      .catch(() =>
        setReqs([
          {
            id: 1,
            school: 'Sunrise Senior School',
            county: 'Kiambu',
            contact: 'Grace Wanjiru — grace@sunrise.ac.ke',
            status: 'Pending',
          },
          {
            id: 2,
            school: 'Valley View Senior School',
            county: 'Machakos',
            contact: 'John Mutiso — john@valley.ac.ke',
            status: 'Pending',
          },
        ]),
      )
  useEffect(() => {
    load()
  }, [])
  return (
    <div>
      <h2>School requests</h2>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>School</th>
              <th>County</th>
              <th>Contact</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {reqs.map((r) => (
              <tr key={r.id}>
                <td>{r.school}</td>
                <td>{r.county}</td>
                <td>{r.contact}</td>
                <td>{r.status}</td>
                <td>
                  {r.status === 'Pending' && (
                    <>
                      <button
                        className="btn small"
                        onClick={async () => {
                          await approveRequest(r.id).catch(() => {})
                          toast.success('Approved — created Standard school')
                          load()
                        }}
                      >
                        Approve
                      </button>{' '}
                      <button
                        className="btn ghost small"
                        onClick={async () => {
                          await declineRequest(r.id).catch(() => {})
                          load()
                        }}
                      >
                        Decline
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <RequestDemoForm onCreated={load} />
    </div>
  )
}
