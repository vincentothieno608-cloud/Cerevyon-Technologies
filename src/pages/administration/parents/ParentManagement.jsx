import React, { useEffect, useState } from 'react'
import { getParents } from '../../../services/administrationService'
import AdminTable from '../../../components/administration/AdminTable'
export default function ParentManagement() {
  const [parents, setParents] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    getParents()
      .then(setParents)
      .finally(() => setLoading(false))
  }, [])
  if (loading) return <p>Loading parents...</p>
  return (
    <AdminTable
      columns={[
        { key: 'full_name', label: 'Parent Name' },
        {
          key: 'learners',
          label: 'Learner(s)',
          render: (r) => r.student_parents?.map((s) => s.students?.full_name).join(', ') || '-',
        },
        { key: 'phone', label: 'Phone' },
        { key: 'relationship', label: 'Relationship' },
        { key: 'status', label: 'Status' },
      ]}
      data={parents}
      emptyText="No parents yet. Parents are created automatically when you register a student."
    />
  )
}
