import { useState } from 'react'
import { FaPrint } from 'react-icons/fa'
import { printPage } from '../../../utils/print'
import TeachersDutyTable from './TeachersDutyTable'
import PrefectsDutyTable from './PrefectsDutyTable'
import NonTeachingDutyTable from './NonTeachingDutyTable'

export default function StaffDuties() {
  const [tab, setTab] = useState('Teachers')
  return (
    <div>
      <div className="tt-row-between no-print">
        <h3>Staff Duties</h3>
        <button
          type="button"
          className="tt-btn-light"
          onClick={() => printPage({ size: 'A4 landscape', margin: '10mm' })}
        >
          <FaPrint /> Print / Save PDF
        </button>
      </div>
      <div className="tt-tabs">
        {['Teachers', 'Prefects / Student Council', 'Non-Teaching Staff'].map((t) => (
          <button
            key={t}
            className={tab === t ? 'tt-tab active' : 'tt-tab'}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 'Teachers' && <TeachersDutyTable />}
      {tab === 'Prefects / Student Council' && <PrefectsDutyTable />}
      {tab === 'Non-Teaching Staff' && <NonTeachingDutyTable />}
    </div>
  )
}
