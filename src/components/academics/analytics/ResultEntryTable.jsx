// CBE UNCHANGED - ONLY layout is screenshot style: Students = rows, Subjects = columns

import '../../../styles/analytics.css'
import {
  FaSearch,
  FaDownload,
  FaUpload,
  FaPlus,
  FaEdit,
  FaTrash,
  FaUndo,
  FaSave,
  FaCheck,
  FaChevronLeft,
  FaChevronRight,
} from 'react-icons/fa'

// FIXED CBE ORDER - DO NOT CHANGE
const ELECTIVES_BY_PATHWAY = {
  STEM: ['Biology', 'Chemistry', 'Physics'],
  'Social Sciences': ['History', 'Business Studies', 'Literature'],
  'Arts & Sports Science': ['Music & Dance', 'Fine Art', 'Sports & Recreation'],
}

const RUBRICS = [
  'Exceeding Expectations',
  'Meeting Expectations',
  'Approaching Expectations',
  'Below Expectations',
]

const EXAM_KEYS = ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3']
const RUBRIC_KEYS = ['pe', 'ict', 'pastoral']

// CBE Grade from Marks (%)
export const gradeFromMarks = (marks) => {
  if (marks === '' || marks === null || marks === undefined) return '-'
  const m = Number(marks)
  if (Number.isNaN(m)) return 'Invalid'
  if (m > 100) return 'Invalid'
  if (m >= 90) return 'EE1'
  if (m >= 75) return 'EE2'
  if (m >= 58) return 'ME1'
  if (m >= 41) return 'ME2'
  if (m >= 31) return 'AE1'
  if (m >= 21) return 'AE2'
  if (m >= 11) return 'BE1'
  return 'BE2'
}

const mathsLabel = (pathway) => (pathway === 'STEM' ? 'Core' : 'Essential')

export default function ResultEntryTable({
  students = [],
  onStudentsChange,
  classLabel = 'Form 4 Science',
  onClassChange,
  pathwayFilter = 'All',
  onPathwayChange,
  onSave,
  onSubmit,
  onReset,
  savedMsg = '',
}) {
  const setStudents = (next) => {
    if (onStudentsChange) onStudentsChange(next)
  }

  const updateMark = (id, key, val) => {
    setStudents(
      students.map((s) => (s.id === id ? { ...s, marks: { ...s.marks, [key]: val } } : s)),
    )
  }

  const updateRubric = (id, key, val) => {
    setStudents(
      students.map((s) => (s.id === id ? { ...s, rubrics: { ...s.rubrics, [key]: val } } : s)),
    )
  }

  const updateField = (id, key, val) => {
    setStudents(students.map((s) => (s.id === id ? { ...s, [key]: val } : s)))
  }

  const handleAdd = () => {
    const nextId = students.length ? Math.max(...students.map((s) => s.id)) + 1 : 1
    setStudents([
      ...students,
      {
        id: nextId,
        name: '',
        adm: '',
        pathway: 'STEM',
        marks: { english: '', kiswahili: '', mathematics: '', csl: '', e1: '', e2: '', e3: '' },
        rubrics: {
          pe: 'Meeting Expectations',
          ict: 'Meeting Expectations',
          pastoral: 'Meeting Expectations',
        },
      },
    ])
  }

  const handleDelete = (id) => {
    setStudents(students.filter((s) => s.id !== id))
  }

  const electiveHeaders =
    pathwayFilter && pathwayFilter !== 'All'
      ? ELECTIVES_BY_PATHWAY[pathwayFilter]
      : ['Elective 1', 'Elective 2', 'Elective 3']

  return (
    <div className="result-entry-table-block">
      {/* CONTROLS - layout copied from screenshot ONLY */}
      <div className="table-controls">
        <div className="table-controls-left">
          <label>
            Class:
            <select
              value={classLabel}
              onChange={(e) => onClassChange && onClassChange(e.target.value)}
            >
              <option>Form 4 Science</option>
              <option>Form 4A</option>
              <option>Form 4B</option>
              <option>Form 3 Science</option>
              <option>Grade 10</option>
              <option>Grade 11</option>
              <option>Grade 12</option>
            </select>
          </label>

          <label>
            Pathway:
            <select
              value={pathwayFilter}
              onChange={(e) => onPathwayChange && onPathwayChange(e.target.value)}
            >
              <option value="All">All Pathways</option>
              <option value="STEM">STEM</option>
              <option value="Social Sciences">Social Sciences</option>
              <option value="Arts & Sports Science">Arts &amp; Sports Science</option>
            </select>
          </label>

          <div className="search-box">
            <FaSearch />
            <input placeholder="Search students..." onChange={(e) => {}} />
            <span className="search-hint">Search is handled by parent via students prop</span>
          </div>
        </div>

        <div className="table-controls-right">
          <button className="btn-outline" type="button">
            <FaDownload /> Import
          </button>
          <button className="btn-outline" type="button">
            <FaUpload /> Export
          </button>
          <button className="btn-primary" type="button" onClick={handleAdd}>
            <FaPlus /> Add Result
          </button>
        </div>
      </div>

      {/* HORIZONTAL CBE TABLE */}
      <div className="table-wrap">
        <table className="result-entry-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>Adm No.</th>
              <th>Pathway</th>
              <th colSpan="4">Section A — Compulsory Core (4)</th>
              <th colSpan="3">Section B — Pathway Electives (3)</th>
              <th colSpan="3">Section C — Non-Examined (3)</th>
              <th>Actions</th>
            </tr>
            <tr className="sub-header">
              <th></th>
              <th></th>
              <th></th>
              <th></th>
              <th>English</th>
              <th>Kiswahili / KSL</th>
              <th>Mathematics</th>
              <th>CSL</th>
              <th>{electiveHeaders[0]}</th>
              <th>{electiveHeaders[1]}</th>
              <th>{electiveHeaders[2]}</th>
              <th>PE</th>
              <th>ICT Skills</th>
              <th>Pastoral</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {students.map((s, i) => {
              const electives = ELECTIVES_BY_PATHWAY[s.pathway] || ELECTIVES_BY_PATHWAY.STEM
              return (
                <tr key={s.id} className={i % 2 === 1 ? 'alt' : ''}>
                  <td>{i + 1}</td>
                  <td>
                    <input
                      className="name-input"
                      value={s.name}
                      onChange={(e) => updateField(s.id, 'name', e.target.value)}
                      placeholder="Name"
                    />
                  </td>
                  <td>
                    <input
                      className="adm-input"
                      value={s.adm}
                      onChange={(e) => updateField(s.id, 'adm', e.target.value)}
                      placeholder="ADM"
                    />
                  </td>
                  <td>
                    <select
                      value={s.pathway}
                      onChange={(e) => updateField(s.id, 'pathway', e.target.value)}
                    >
                      <option value="STEM">STEM</option>
                      <option value="Social Sciences">Social Sciences</option>
                      <option value="Arts & Sports Science">Arts &amp; Sports</option>
                    </select>
                  </td>

                  {/* Section A + B: Marks (%) + auto Grade */}
                  {EXAM_KEYS.map((k, idx) => {
                    const isElective = k.startsWith('e')
                    const electiveName = isElective ? electives[idx - 4] : null
                    const val = s.marks?.[k] ?? ''
                    const invalid =
                      val !== '' &&
                      (Number(val) > 100 || Number(val) < 0 || Number.isNaN(Number(val)))
                    return (
                      <td key={k} className={invalid ? 'invalid' : val === '' ? 'incomplete' : ''}>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={val}
                          onChange={(e) => updateMark(s.id, k, e.target.value)}
                          placeholder="-"
                        />
                        <small>
                          {k === 'mathematics'
                            ? `Maths - ${mathsLabel(s.pathway)} • ${gradeFromMarks(val)}`
                            : isElective
                              ? `${electiveName} • ${gradeFromMarks(val)}`
                              : gradeFromMarks(val)}
                        </small>
                        {invalid && <small className="error">Max 100</small>}
                      </td>
                    )
                  })}

                  {/* Section C: Rubric ONLY - no marks */}
                  {RUBRIC_KEYS.map((k) => (
                    <td key={k}>
                      <select
                        value={s.rubrics?.[k] || 'Meeting Expectations'}
                        onChange={(e) => updateRubric(s.id, k, e.target.value)}
                      >
                        {RUBRICS.map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                  ))}

                  <td className="actions">
                    <button className="icon-btn edit" type="button" title="Edit">
                      <FaEdit />
                    </button>
                    <button
                      className="icon-btn delete"
                      type="button"
                      title="Delete"
                      onClick={() => handleDelete(s.id)}
                    >
                      <FaTrash />
                    </button>
                  </td>
                </tr>
              )
            })}
            {students.length === 0 && (
              <tr>
                <td colSpan="15" className="empty">
                  No students. Click Add Result.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <span>
          Showing 1 - {students.length} of {students.length} students • Pathway: {pathwayFilter}
        </span>
        <span className="pagination">
          <FaChevronLeft /> <strong>1</strong> <FaChevronRight />
        </span>
      </div>

      <div className="table-actions">
        {savedMsg && (
          <span className="saved-msg">
            <FaCheck /> {savedMsg}
          </span>
        )}
        <button className="btn-outline" type="button" onClick={onReset}>
          <FaUndo /> Reset
        </button>
        <button className="btn-outline" type="button" onClick={onSave}>
          <FaSave /> Save Results
        </button>
        <button className="btn-primary" type="button" onClick={onSubmit}>
          <FaCheck /> Submit Final
        </button>
      </div>

      <p className="table-note">
        CBE: Core (Rows 1-4) for every learner. Electives (Rows 5-7) from learner&apos;s registered
        pathway. Non-Examined (Rows 8-10) use rubric only — no marks.
      </p>
    </div>
  )
}
