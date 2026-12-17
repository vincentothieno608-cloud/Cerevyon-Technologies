import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaArrowLeft, FaCalendarAlt, FaPrint } from 'react-icons/fa'
import { printPage } from '../../../utils/print'
import {
  classApi,
  subjectApi,
  timeSlotApi,
  timetableApi,
} from '../../../services/timetable.service'

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

export default function TeacherTimetablePage() {
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadSchedule() {
      try {
        const [timetables, classes, subjects, timeSlots] = await Promise.all([
          timetableApi.list(),
          classApi.list(),
          subjectApi.list(),
          timeSlotApi.list(),
        ])
        const classesById = new Map(classes.map((classItem) => [classItem.id, classItem]))
        const subjectsByCode = new Map(subjects.map((subject) => [subject.code, subject]))
        const timeSlotsByTimetable = new Map()
        timeSlots.forEach((slot) => {
          if (!slot.timetable_id || !slot.lesson_number) return
          const slots = timeSlotsByTimetable.get(slot.timetable_id) || new Map()
          slots.set(slot.lesson_number, `${slot.start_time}-${slot.end_time}`)
          timeSlotsByTimetable.set(slot.timetable_id, slots)
        })
        const timetableEntries = await Promise.all(
          timetables.map(async (timetable) => ({
            timetable,
            entries: await timetableApi.entries(timetable.id),
          })),
        )
        const assignments = timetableEntries.flatMap(({ timetable, entries }) =>
          entries.map((entry) => {
            const classItem = classesById.get(entry.class_id)
            return {
              id: entry.id,
              timetable: timetable.title,
              term: timetable.term,
              day: entry.day,
              lesson: entry.lesson_number,
              time: timeSlotsByTimetable.get(timetable.id)?.get(entry.lesson_number) || '',
              className: classItem
                ? `${classItem.grade} ${classItem.stream_name}`
                : 'Assigned class',
              subject: subjectsByCode.get(entry.subject_code)?.name || entry.subject_code,
              room: entry.room || '',
            }
          }),
        )
        assignments.sort(
          (left, right) =>
            DAY_ORDER.indexOf(left.day) - DAY_ORDER.indexOf(right.day) ||
            left.lesson - right.lesson ||
            left.className.localeCompare(right.className),
        )

        if (active) setRows(assignments)
      } catch (loadError) {
        if (active)
          setError(
            loadError instanceof Error ? loadError.message : 'Could not load your timetable.',
          )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadSchedule()
    return () => {
      active = false
    }
  }, [])

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: '24px' }}>
      <div className="no-print">
        <button type="button" onClick={() => navigate('/academics')}>
          <FaArrowLeft /> Back to Academics
        </button>{' '}
        <button type="button" onClick={() => printPage({ size: 'A4 landscape', margin: '10mm' })}>
          <FaPrint /> Print / Save PDF
        </button>
      </div>
      <header style={{ margin: '24px 0' }}>
        <h1>
          <FaCalendarAlt /> My Assigned Timetable
        </h1>
        <p>Only timetable lessons assigned to your linked teacher account are shown.</p>
      </header>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p role="status">Loading your timetable...</p>
      ) : rows.length ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Lesson</th>
                <th scope="col">Time</th>
                <th scope="col">Class</th>
                <th scope="col">Subject</th>
                <th scope="col">Room</th>
                <th scope="col">Timetable</th>
                <th scope="col">Term</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.day}</td>
                  <td>{row.lesson}</td>
                  <td>{row.time || 'Not specified'}</td>
                  <td>{row.className}</td>
                  <td>{row.subject}</td>
                  <td>{row.room || 'Not specified'}</td>
                  <td>{row.timetable}</td>
                  <td>{row.term || 'Current term'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : !error ? (
        <p>
          No timetable lessons are assigned to your account yet. Ask your School Admin to link your
          teacher account and assign your classes and subjects.
        </p>
      ) : null}
    </main>
  )
}
