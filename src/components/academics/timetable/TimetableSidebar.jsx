import {
  FaTable,
  FaClock,
  FaBook,
  FaUsers,
  FaChalkboardTeacher,
  FaLock,
  FaUserShield,
  FaCalendarWeek,
  FaEye,
  FaBrain,
  FaBullhorn,
} from 'react-icons/fa'
import { useTimetable } from '../../../context/academics/timetable/TimetableContext'

const MAIN = [
  ['Timetables', FaTable],
  ['Time Slots', FaClock],
  ['Subjects', FaBook],
  ['Classes', FaUsers],
  ['Teachers', FaChalkboardTeacher],
  ['Constraints', FaLock],
  ['Staff Duties', FaUserShield],
]
const MORE = [
  ['Weekend Timetable', FaCalendarWeek],
  ['Parent View', FaEye],
  ['Brain Mix Score', FaBrain],
  ['Sell Cerevyon', FaBullhorn],
]
export default function TimetableSidebar() {
  const { module, setModule } = useTimetable()
  return (
    <aside className="tt-sidebar">
      <div className="tt-workspace">School Workspace</div>
      <p className="tt-side-label">MAIN</p>
      {MAIN.map(([name, Icon]) => (
        <button
          key={name}
          className={module === name ? 'tt-nav active' : 'tt-nav'}
          onClick={() => setModule(name)}
        >
          <Icon /> {name}
        </button>
      ))}
      <p className="tt-side-label">MORE</p>
      {MORE.map(([name, Icon]) => (
        <button
          key={name}
          className={module === name ? 'tt-nav active' : 'tt-nav'}
          onClick={() => setModule(name)}
        >
          <Icon /> {name}
        </button>
      ))}
      <div className="tt-cbe-badge">
        CBE ONLY • Grades 10-12
        <br />
        Kenya 40 Rule • 40 Lessons / Week
      </div>
    </aside>
  )
}
