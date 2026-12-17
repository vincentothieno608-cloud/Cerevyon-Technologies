import React from 'react'
export default function WhoCanDoWhat() {
  return (
    <div className="card">
      <h3>Who can do what</h3>
      <table>
        <thead>
          <tr>
            <th>Role</th>
            <th>Can do</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <b>Super Admin</b>
            </td>
            <td>Change rate per student, manage team, suspend schools, full access</td>
          </tr>
          <tr>
            <td>Finance</td>
            <td>View billing / record M-Pesa only</td>
          </tr>
          <tr>
            <td>Support</td>
            <td>View schools / tickets only</td>
          </tr>
          <tr>
            <td>Technical</td>
            <td>View system / flags only</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
