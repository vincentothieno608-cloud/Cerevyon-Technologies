// RESTRUCTURED: CBE content UNCHANGED, ONLY table layout copied from screenshot
// Horizontal table: Students = rows, Subjects = columns

import { useEffect, useState } from 'react'
import {
  FaPen,
  FaFilter,
  FaBook,
  FaUsers,
  FaCalendarAlt,
  FaLayerGroup,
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
  FaSchool,
  FaGraduationCap,
} from 'react-icons/fa'

// src/pages/academics/analytics/AnalyticsPage.jsx
// src/pages/academics/analytics/RankingsPage.jsx
// src/pages/academics/analytics/ResultEntryPage.jsx
import '../../../styles/analytics.css'
import { useSchool } from '../../../context/academics/analytics/SchoolContext'
import { loadResultEntry, saveResults } from '../../../services/academics/analytics/resultService'

// CBE FIXED ORDER - DO NOT CHANGE
// Rows 1-4 Core | Rows 5-7 Electives (per pathway) | Rows 8-10 Non-Examined (rubric only)
const CORE_SUBJECTS = [
  { key: 'english', label: 'English' },
  { key: 'kiswahili', label: 'Kiswahili / KSL' },
  { key: 'mathematics', label: 'Mathematics' }, // Core for STEM, Essential for others - label set per learner
  { key: 'csl', label: 'CSL' },
]

const ELECTIVES_BY_PATHWAY = {
  STEM: ['Biology', 'Chemistry', 'Physics'],
  'Social Sciences': ['History', 'Business Studies', 'Literature'],
  'Arts & Sports Science': ['Music & Dance', 'Fine Art', 'Sports & Recreation'],
}

const NON_EXAMINED = [
  { key: 'pe', label: 'PE' },
  { key: 'ict', label: 'ICT Skills' },
  { key: 'pastoral', label: 'Pastoral' },
]

const RUBRICS = [
  'Exceeding Expectations',
  'Meeting Expectations',
  'Approaching Expectations',
  'Below Expectations',
]

// CBE Grade from Marks (%) - School CBE scale used in Result Entry display
const gradeFromMarks = (marks) => {
  if (marks === '' || marks === null || marks === undefined) return '-'
  const m = Number(marks)
  if (m >= 90) return 'EE1'
  if (m >= 75) return 'EE2'
  if (m >= 58) return 'ME1'
  if (m >= 41) return 'ME2'
  if (m >= 31) return 'AE1'
  if (m >= 21) return 'AE2'
  if (m >= 11) return 'BE1'
  return 'BE2'
}

export default function ResultEntryForm({ filters, onChange }) {
  const values = filters || {
    grade: '10',
    stream: '10A',
    subject: 'Biology',
    assessmentType: 'CAT',
    term: 'Term 2 2026',
    school: '',
    classLabel: 'Form 4 Science',
    pathwayFilter: 'All',
    academicYear: '2025 - 2026',
  }

  const { currentSchool } = useSchool()
  const [students, setStudents] = useState([])
  const [savedStudents, setSavedStudents] = useState([])
  const [search, setSearch] = useState('')
  const [savedMsg, setSavedMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // LOAD - merge registered students (roster) with any saved results.
  // Registered students appear here even before results are entered.
  const load = async () => {
    if (!currentSchool?.id) return
    setLoading(true)
    setErrorMsg('')
    try {
      const { students: loaded, rosterCount, savedCount } = await loadResultEntry({
        schoolId: currentSchool.id,
        academicYear: values.academicYear,
        term: values.term,
        classLabel: values.classLabel,
        grade: values.grade,
        stream: values.stream,
        pathway: values.pathwayFilter,
      })
      setStudents(loaded)
      setSavedStudents(loaded)
      setSavedMsg(
        loaded.length
          ? `Loaded ${loaded.length} students (${rosterCount} registered, ${savedCount} with saved results) • ${values.classLabel} • ${values.term}`
          : `No registered students found for ${values.grade} • ${values.stream}. Register students in Administration first.`,
      )
    } catch (err) {
      console.warn('Result entry load failed:', err?.message)
      setErrorMsg(err?.message || 'Could not load students/results. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  // Auto-load once when the school becomes available (manual Load reloads).
  useEffect(() => {
    if (currentSchool?.id && students.length === 0) load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSchool?.id])

  const handle = (key, val) => {
    if (onChange) onChange({ ...values, [key]: val })
  }

  const mathsLabel = (pathway) =>
    pathway === 'STEM' ? 'Mathematics - Core' : 'Mathematics - Essential'

  const updateMark = (id, key, val) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, marks: { ...s.marks, [key]: val } } : s)),
    )
    setSavedMsg('')
  }

  const updateRubric = (id, key, val) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, rubrics: { ...s.rubrics, [key]: val } } : s)),
    )
    setSavedMsg('')
  }

  const filtered = students.filter((s) => {
    const q = search.toLowerCase()
    const matchesSearch = s.name.toLowerCase().includes(q) || s.adm.toLowerCase().includes(q)
    const matchesPathway =
      !values.pathwayFilter || values.pathwayFilter === 'All'
        ? true
        : s.pathway === values.pathwayFilter
    return matchesSearch && matchesPathway
  })

  // Elective column headers: show the pathway's real electives when filtered,
  // otherwise show Elective 1/2/3 - NEVER same electives for every learner in data
  const electiveHeaders =
    values.pathwayFilter && values.pathwayFilter !== 'All'
      ? ELECTIVES_BY_PATHWAY[values.pathwayFilter]
      : ['Elective 1', 'Elective 2', 'Elective 3']

  const handleAdd = () => {
    const nextId = students.length ? Math.max(...students.map((s) => s.id)) + 1 : 1
    const blank = {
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
    }
    setStudents([...students, blank])
  }

  const handleDelete = (id) => setStudents(students.filter((s) => s.id !== id))
  const handleReset = () => {
    setStudents(savedStudents)
    setSavedMsg('')
  }
  const persist = async (isFinal) => {
    if (!currentSchool?.id) {
      setErrorMsg('No school is linked to your account. Reload after login and try again.')
      return
    }
    setSaving(true)
    setErrorMsg('')
    try {
      await saveResults({
        students,
        meta: {
          schoolId: currentSchool.id,
          school: currentSchool.name,
          academicYear: values.academicYear,
          term: values.term,
          classLabel: values.classLabel,
          grade: values.grade,
          stream: values.stream,
          assessmentType: values.assessmentType,
        },
        isFinal,
      })
      setSavedStudents(students)
      setSavedMsg(isFinal ? 'Results submitted successfully - Final' : 'Results saved successfully')
    } catch (err) {
      console.warn('Result entry save failed:', err?.message)
      setErrorMsg(err?.message || 'Save failed. Check your connection and try again.')
    } finally {
      setSaving(false)
    }
  }
  const handleSave = () => persist(false)
  const handleSubmit = () => persist(true)

  return (
    <div className="result-entry-page">
      {/* HEADER - CBE header kept */}
      <div className="result-entry-header">
        <div className="header-left">
          <span className="header-icon">
            <FaPen />
          </span>
          <div>
            <h2>
              Result Entry <span>— Senior School (CBE)</span>
            </h2>
            <p>Enter and manage student examination results</p>
          </div>
        </div>
        <div className="header-right">
          <span>
            <FaSchool /> {values.school || ''}
          </span>
          <span>
            <FaCalendarAlt /> Academic Year: {values.academicYear || '2025 - 2026'}
          </span>
          <span>{values.term}</span>
        </div>
      </div>

      {/* FILTERS - your original File 9 filters, kept */}
      <div className="card result-entry-form">
        <div className="card-header">
          <h3>
            <FaPen /> Result Entry — Select Class & Subject
          </h3>
          <span className="form-term">
            <FaCalendarAlt /> {values.term}
          </span>
        </div>
        <div className="form-grid">
          <label>
            <span>
              <FaLayerGroup /> Grade
            </span>
            <select value={values.grade} onChange={(e) => handle('grade', e.target.value)}>
              <option value="10">Grade 10</option>
              <option value="11">Grade 11</option>
              <option value="12">Grade 12</option>
            </select>
          </label>
          <label>
            <span>
              <FaUsers /> Stream
            </span>
            <select value={values.stream} onChange={(e) => handle('stream', e.target.value)}>
              <option value="10A">10A</option>
              <option value="10B">10B</option>
              <option value="11A">11A</option>
              <option value="11B">11B</option>
              <option value="12A">12A</option>
              <option value="12B">12B</option>
            </select>
          </label>
          <label>
            <span>
              <FaBook /> Subject — Fixed CBE Order
            </span>
            <select value={values.subject} onChange={(e) => handle('subject', e.target.value)}>
              <optgroup label="Rows 1-4 — Compulsory Core">
                <option>English</option>
                <option>Kiswahili / KSL</option>
                <option>Mathematics - Core Mathematics</option>
                <option>Mathematics - Essential Mathematics</option>
                <option>Community Service Learning (CSL)</option>
              </optgroup>
              <optgroup label="Rows 5-7 — Pathway Electives">
                <option>Biology</option>
                <option>Chemistry</option>
                <option>Physics</option>
                <option>Agriculture</option>
                <option>Computer Studies</option>
                <option>History</option>
                <option>Geography</option>
                <option>Business Studies</option>
                <option>Literature</option>
                <option>Music &amp; Dance</option>
                <option>Theatre &amp; Film</option>
                <option>Fine Art</option>
                <option>Sports &amp; Recreation</option>
              </optgroup>
            </select>
          </label>
          <label>
            <span>
              <FaFilter /> Assessment Type
            </span>
            <select
              value={values.assessmentType}
              onChange={(e) => handle('assessmentType', e.target.value)}
            >
              <option value="CAT">CAT</option>
              <option value="Project">Project</option>
              <option value="Practical">Practical</option>
              <option value="Portfolio">Portfolio</option>
              <option value="Exam">Exam</option>
            </select>
          </label>
          <label>
            <span>
              <FaCalendarAlt /> Term
            </span>
            <select value={values.term} onChange={(e) => handle('term', e.target.value)}>
              <option>Term 1 2026</option>
              <option>Term 2 2026</option>
              <option>Term 3 2026</option>
            </select>
          </label>
          <label>
            <span>
              <FaGraduationCap /> Pathway Filter
            </span>
            <select
              value={values.pathwayFilter || 'All'}
              onChange={(e) => handle('pathwayFilter', e.target.value)}
            >
              <option value="All">All Pathways</option>
              <option value="STEM">STEM</option>
              <option value="Social Sciences">Social Sciences</option>
              <option value="Arts & Sports Science">Arts &amp; Sports Science</option>
            </select>
          </label>
        </div>
        <p className="form-note">
          Selected: Grade {values.grade} • Stream {values.stream} • {values.subject} •{' '}
          {values.assessmentType} • {values.term}
          <br />
          Core (Rows 1-4) show for every learner. Electives (Rows 5-7) come from each learner&apos;s
          registered pathway.
        </p>
      </div>

      {/* TABLE CONTROLS - layout copied from screenshot ONLY */}
      <div className="table-controls">
        <div className="table-controls-left">
          <label>
            Class:
            <select
              value={values.classLabel || 'Form 4 Science'}
              onChange={(e) => handle('classLabel', e.target.value)}
            >
              <option>Form 4 Science</option>
              <option>Form 4A</option>
              <option>Form 4B</option>
              <option>Form 3 Science</option>
            </select>
          </label>
          <div className="search-box">
            <FaSearch />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search students..."
            />
          </div>
        </div>
        <div className="table-controls-right">
          <button className="btn-outline" type="button" onClick={load} disabled={loading}>
            <FaUsers /> {loading ? 'Loading…' : 'Load Students'}
          </button>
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
      {errorMsg ? <div className="result-entry-error">{errorMsg}</div> : null}

      {/* HORIZONTAL CBE TABLE - students = rows, subjects = columns */}
      <div className="table-wrap">
        <table className="result-entry-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>Adm No.</th>
              <th colSpan="4">Section A — Compulsory Core (4)</th>
              <th colSpan="3">Section B — Pathway Electives (3)</th>
              <th colSpan="3">Section C — Non-Examined (3)</th>
              <th>Actions</th>
            </tr>
            <tr className="sub-header">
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
            {filtered.map((s, i) => (
              <tr key={s.id} className={i % 2 === 1 ? 'alt' : ''}>
                <td>{i + 1}</td>
                <td>
                  <input
                    className="name-input"
                    value={s.name}
                    onChange={(e) =>
                      setStudents(
                        students.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)),
                      )
                    }
                    placeholder="Name"
                  />
                </td>
                <td>
                  <input
                    className="adm-input"
                    value={s.adm}
                    onChange={(e) =>
                      setStudents(
                        students.map((x) => (x.id === s.id ? { ...x, adm: e.target.value } : x)),
                      )
                    }
                    placeholder="ADM"
                  />
                </td>
                {['english', 'kiswahili', 'mathematics', 'csl'].map((k) => (
                  <td key={k}>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      className={s.marks[k] === '' ? 'incomplete' : ''}
                      value={s.marks[k]}
                      onChange={(e) => updateMark(s.id, k, e.target.value)}
                      placeholder="-"
                    />
                    <small>
                      {k === 'mathematics' ? mathsLabel(s.pathway) : gradeFromMarks(s.marks[k])}
                    </small>
                  </td>
                ))}
                {['e1', 'e2', 'e3'].map((k, idx) => (
                  <td
                    key={k}
                    title={s.pathway + ' - ' + (ELECTIVES_BY_PATHWAY[s.pathway]?.[idx] || '')}
                  >
                    <input
                      type="number"
                      min="0"
                      max="100"
                      className={s.marks[k] === '' ? 'incomplete' : ''}
                      value={s.marks[k]}
                      onChange={(e) => updateMark(s.id, k, e.target.value)}
                      placeholder="-"
                    />
                    <small>
                      {ELECTIVES_BY_PATHWAY[s.pathway]?.[idx] || ''} • {gradeFromMarks(s.marks[k])}
                    </small>
                  </td>
                ))}
                {['pe', 'ict', 'pastoral'].map((k) => (
                  <td key={k}>
                    <select
                      value={s.rubrics[k]}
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
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <span>
          Showing 1 - {filtered.length} of {filtered.length} students • Pathway:{' '}
          {values.pathwayFilter || 'All'}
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
        <button className="btn-outline" type="button" onClick={handleReset}>
          <FaUndo /> Reset
        </button>
        <button className="btn-outline" type="button" onClick={handleSave} disabled={saving}>
          <FaSave /> {saving ? 'Saving…' : 'Save Results'}
        </button>
        <button className="btn-primary" type="button" onClick={handleSubmit} disabled={saving}>
          <FaCheck /> Submit Final
        </button>
      </div>
    </div>
  )
}
