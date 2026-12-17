import { FaDoorOpen } from 'react-icons/fa'
import { useState } from 'react'

export const TIMETABLE_ROOMS = []
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

export default function RoomTimetableView({
  room = 'Biology Lab',
  rooms = TIMETABLE_ROOMS,
  data = {},
  onSelect,
}) {
  const [selectedRoom, setSelectedRoom] = useState(room)
  const timetable = typeof data === 'function' ? data(selectedRoom) : data

  return (
    <div className="tt-card">
      <div className="tt-row-between">
        <h3>
          <FaDoorOpen /> Room / Lab Timetable — {selectedRoom}
        </h3>
        <label className="tt-view-select">
          Select Room
          <select
            className="tt-input"
            value={selectedRoom}
            onChange={(event) => {
              setSelectedRoom(event.target.value)
              onSelect?.(event.target.value)
            }}
          >
            {rooms.map((roomName) => (
              <option key={roomName}>{roomName}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="tt-grid-wrap">
        <table className="tt-grid">
          <thead>
            <tr>
              <th>Day</th>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <th key={n}>L{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((d) => (
              <tr key={d}>
                <td className="tt-stream">{d}</td>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
                  const key = `${d}-${n}`
                  return (
                    <td key={n} className="tt-cell">
                      {timetable[key] || 'Free'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="tt-info">One class per slot per room. Lab clash = red.</p>
    </div>
  )
}
