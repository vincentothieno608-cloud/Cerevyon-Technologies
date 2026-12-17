import { FaLayerGroup, FaLock } from 'react-icons/fa'

const DAYS = [
  { name: 'Monday', short: 'Mon' },
  { name: 'Tuesday', short: 'Tue' },
  { name: 'Wednesday', short: 'Wed' },
  { name: 'Thursday', short: 'Thu' },
  { name: 'Friday', short: 'Fri' },
]
const LESSONS = [1, 2, 3, 4, 5, 6, 7, 8]
export const TIMETABLE_STREAMS = []

function getValue(entry, ...keys) {
  if (!entry || typeof entry !== 'object') return ''
  return keys.map((key) => entry[key]).find(Boolean) || ''
}

export default function MasterGrid({ data = {}, onCellClick, selectedCell, swapFeedback }) {
  return (
    <div className="tt-card">
      <h3>Master Timetable — All Streams</h3>
      <p>Click a lesson to select it, then click another cell in the same stream to swap.</p>
      <div className="tt-grid-legend">
        <span>
          <i className="tt-legend-dot valid" /> Green = clash-free swap
        </span>
        <span>
          <i className="tt-legend-dot conflict" /> Red = teacher / room conflict
        </span>
        <span>
          <FaLock /> Locked lessons cannot be moved
        </span>
      </div>
      <div className="tt-grid-wrap">
        <table className="tt-grid">
          <thead>
            <tr>
              <th className="tt-stream-head">
                Stream / Room
                <br />
                <small>40 lessons / week</small>
              </th>
              {DAYS.map((day) => (
                <th key={day.name} colSpan={8}>
                  {day.name}
                  <small>{day.short}</small>
                </th>
              ))}
            </tr>
            <tr>
              <th aria-label="Lesson number" />
              {DAYS.map((day) =>
                LESSONS.map((lesson) => (
                  <th key={`${day.name}-${lesson}`} className="tt-lesson-head">
                    {lesson}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {TIMETABLE_STREAMS.map((stream) => (
              <tr key={stream.name}>
                <td className="tt-stream">
                  <span>{stream.name}</span>
                  <small>{stream.room}</small>
                </td>
                {DAYS.map((day) =>
                  LESSONS.map((lesson) => {
                    const key = `${stream.name}|${day.name}-${lesson}`
                    const entry = data[key]
                    const subject =
                      typeof entry === 'string'
                        ? entry
                        : getValue(entry, 'subject', 'subject_code', 'Subject')
                    const teacher = getValue(entry, 'teacher', 'teacher_name', 'Teacher')
                    const room = getValue(entry, 'room', 'Room') || stream.room
                    const isLocked = Boolean(
                      entry && typeof entry === 'object' && (entry.isLocked || entry.is_locked),
                    )
                    const isCombined = Boolean(
                      entry && typeof entry === 'object' && (entry.isCombined || entry.is_combined),
                    )
                    const isSelected = selectedCell === key
                    const feedback =
                      swapFeedback && swapFeedback.keys.includes(key) ? swapFeedback : null
                    const classes = [
                      'tt-cell',
                      isLocked ? 'locked' : '',
                      isSelected ? 'selected' : '',
                      feedback ? (feedback.valid ? 'swap-valid' : 'swap-conflict') : '',
                    ]
                      .filter(Boolean)
                      .join(' ')
                    const title = [
                      `Subject: ${subject || '—'}`,
                      `Teacher: ${teacher || '—'}`,
                      `Room: ${room}`,
                      `Combined: ${isCombined ? 'Yes' : 'No'}`,
                      `Locked: ${isLocked ? 'Yes' : 'No'}`,
                    ].join(' | ')

                    return (
                      <td
                        key={key}
                        className={classes}
                        onClick={() =>
                          onCellClick?.({
                            key,
                            stream: stream.name,
                            room: stream.room,
                            day: day.name,
                            lesson,
                            entry,
                          })
                        }
                        title={title}
                      >
                        <span>{subject || '·'}</span>
                        {isCombined && (
                          <FaLayerGroup className="tt-combined" aria-label="Combined lesson" />
                        )}
                        {isLocked && <FaLock className="tt-lock" aria-label="Locked lesson" />}
                      </td>
                    )
                  }),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
