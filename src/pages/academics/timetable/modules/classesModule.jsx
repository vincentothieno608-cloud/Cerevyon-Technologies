import { useState } from 'react'
import ClassDirectory from '../../../../components/academics/timetable/ClassDirectory'
import ClassTimetableView from '../../../../components/academics/timetable/ClassTimetableView'

export default function ClassesModule() {
  const [selected, setSelected] = useState(null)
  return (
    <div>
      <ClassDirectory onSelect={(c) => setSelected(c)} />
      {selected && <ClassTimetableView className={selected.name} />}
    </div>
  )
}
