// SchoolPicker — shown when an account can access MORE THAN ONE school.
// The user chooses the school they want to open, by name or by SCHOOL CODE.
// Each school's records stay private to its own users (database RLS).
import React, { useState } from 'react'
import { FaSchool, FaKey } from 'react-icons/fa'

export default function SchoolPicker({ schools, onSelect }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  function submitCode(event) {
    event.preventDefault()
    const trimmed = code.trim()
    if (!trimmed) {
      setError('Enter your school code.')
      return
    }
    if (!onSelect(trimmed)) {
      setError(`No school found with code "${trimmed}". Check the code and try again.`)
    }
  }

  return (
    <div
      className="school-picker-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Choose your school"
    >
      <div className="school-picker-card">
        <h2>
          <FaSchool /> Choose your school
        </h2>
        <p className="school-picker-sub">
          Your account is linked to more than one school. Select the school you want to open —
          each school&apos;s records stay private to its own users.
        </p>

        <div className="school-picker-list">
          {schools.map((school) => (
            <button
              key={school.id}
              type="button"
              className="school-picker-item"
              onClick={() => onSelect(school.id)}
            >
              <strong>{school.name}</strong>
              <span>
                {school.code}
                {school.county ? ` · ${school.county}` : ''}
              </span>
            </button>
          ))}
        </div>

        <form className="school-picker-code" onSubmit={submitCode}>
          <label htmlFor="school-picker-code-input">Or enter a school code</label>
          <div className="school-picker-code-row">
            <input
              id="school-picker-code-input"
              value={code}
              onChange={(event) => {
                setCode(event.target.value)
                setError('')
              }}
              placeholder="e.g. ECS-2026-001"
            />
            <button type="submit">
              <FaKey /> Open
            </button>
          </div>
          {error ? <div className="school-picker-error">{error}</div> : null}
        </form>
      </div>
    </div>
  )
}