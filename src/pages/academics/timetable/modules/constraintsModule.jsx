import { useState } from 'react'
import ConstraintsPanel from '../../../../components/academics/timetable/ConstraintsPanel'

export default function ConstraintsModule() {
  const [rules, setRules] = useState({})
  return (
    <div>
      <ConstraintsPanel onChange={setRules} />
      <p className="tt-info">Active rules: {Object.values(rules).filter(Boolean).length} / 6</p>
    </div>
  )
}
