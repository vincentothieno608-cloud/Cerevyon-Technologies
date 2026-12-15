import { useState } from 'react';
import TeachersDutyTable from './TeachersDutyTable';
import PrefectsDutyTable from './PrefectsDutyTable';
import NonTeachingDutyTable from './NonTeachingDutyTable';

export default function StaffDuties() {
  const [tab, setTab] = useState('Teachers');
  return (
    <div>
      <div className="tt-tabs">{['Teachers','Prefects / Student Council','Non-Teaching Staff'].map(t => <button key={t} className={tab === t ? 'tt-tab active' : 'tt-tab'} onClick={() => setTab(t)}>{t}</button>)}</div>
      {tab === 'Teachers' && <TeachersDutyTable />}
      {tab === 'Prefects / Student Council' && <PrefectsDutyTable />}
      {tab === 'Non-Teaching Staff' && <NonTeachingDutyTable />}
    </div>
  );
}