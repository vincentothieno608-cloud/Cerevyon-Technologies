import { FaGraduationCap, FaUserCircle } from 'react-icons/fa'
import { useTimetable } from '../../../context/academics/timetable/TimetableContext'
import { greeting } from './utils'

export default function TimetableHeader() {
  const { term, week, module, setModule, showTimetableManager, setShowTimetableManager } =
    useTimetable()
  const managerIsOpen = module === 'Timetables' && showTimetableManager

  return (
    <header className="tt-header">
      <div className="tt-logo">
        <span className="tt-logo-icon">
          <FaGraduationCap />
        </span>
        <div>
          <b>CEREVYON</b>
          <small>Timetables</small>
        </div>
      </div>
      <div className="tt-school">
        <h1>Timetable Workspace</h1>
        <div className="tt-pills">
          <span>{term}</span>
          <span>Week {week}</span>
          <span className="tt-live">
            <i className="pulse-dot" /> Live from Administration
          </span>
        </div>
        <p className="tt-greet">
          {greeting()} • {new Date().toDateString()} • Let's build a clash-free day.
        </p>
      </div>
      <div className="tt-admin">
        <span className="tt-avatar">
          <FaUserCircle />
        </span>
        <div>
          <b>School Admin</b>
        </div>
        <button
          className="tt-btn-outline"
          onClick={() => {
            setModule('Timetables')
            setShowTimetableManager(!managerIsOpen)
          }}
        >
          {managerIsOpen ? 'Back to Timetable' : 'Manage Timetables'}
        </button>
      </div>
    </header>
  )
}
