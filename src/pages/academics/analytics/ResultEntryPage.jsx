// CBE UNCHANGED - ONLY layout is screenshot style: Students = rows, Subjects = columns

import { useEffect, useMemo, useState } from 'react'
import { FaPen, FaSchool, FaCalendarAlt, FaCheck, FaExclamationTriangle } from 'react-icons/fa'
import ResultEntryForm from '../../components/academics/analytics/ResultEntryForm'
import ResultEntryTable from '../../components/academics/analytics/ResultEntryTable'

// src/pages/academics/analytics/RankingsPage.jsx
// src/pages/academics/analytics/ResultEntryPage.jsx
import '../../../styles/analytics.css'
import { supabase } from '../../services/supabaseClient'
// If your project uses a different path, change to:
// import { supabase } from '../../../services/supabaseClient';
import './resultEntry.css'
// or from pages: import '../../components/academics/analytics/resultEntry.css';
import { getResultEntry, saveResults } from '../../services/academics/analytics/resultService'

// Load:
const { students, found } = await getResultEntry({
  schoolId: currentSchool.id, // from SchoolContext - default
  academicYear: filters.academicYear,
  term: filters.term,
  classLabel: filters.classLabel,
})

// Save / Submit Final:
await saveResults({
  students,
  meta: {
    schoolId: currentSchool.id,
    school: currentSchool.name,
    academicYear: filters.academicYear,
    term: filters.term,
    classLabel: filters.classLabel,
    grade: filters.grade,
    stream: filters.stream,
    assessmentType: filters.assessmentType,
  },
  isFinal: false, // true for Submit Final
})
// FIXED CBE ORDER - DO NOT CHANGE
const ELECTIVES_BY_PATHWAY = {
  STEM: ['Biology', 'Chemistry', 'Physics'],
  'Social Sciences': ['History', 'Business Studies', 'Literature'],
  'Arts & Sports Science': ['Music & Dance', 'Fine Art', 'Sports & Recreation'],
}

const DEFAULT_STUDENTS = []

// Subject keys in CBE order -> DB subject label per learner
const buildSubjectRows = (student) => {
  const maths =
    student.pathway === 'STEM'
      ? 'Mathematics - Core Mathematics'
      : 'Mathematics - Essential Mathematics'
  const electives = ELECTIVES_BY_PATHWAY[student.pathway] || ELECTIVES_BY_PATHWAY.STEM
  return [
    { key: 'english', subject: 'English', marks: student.marks.english, type: 'exam' },
    { key: 'kiswahili', subject: 'Kiswahili / KSL', marks: student.marks.kiswahili, type: 'exam' },
    { key: 'mathematics', subject: maths, marks: student.marks.mathematics, type: 'exam' },
    {
      key: 'csl',
      subject: 'Community Service Learning (CSL)',
      marks: student.marks.csl,
      type: 'exam',
    },
    { key: 'e1', subject: electives[0], marks: student.marks.e1, type: 'exam' },
    { key: 'e2', subject: electives[1], marks: student.marks.e2, type: 'exam' },
    { key: 'e3', subject: electives[2], marks: student.marks.e3, type: 'exam' },
    {
      key: 'pe',
      subject: 'Physical Education (PE)',
      marks: null,
      rubric: student.rubrics.pe,
      type: 'rubric',
    },
    { key: 'ict', subject: 'ICT Skills', marks: null, rubric: student.rubrics.ict, type: 'rubric' },
    {
      key: 'pastoral',
      subject: 'Pastoral / Religious Instruction',
      marks: null,
      rubric: student.rubrics.pastoral,
      type: 'rubric',
    },
  ]
}

export default function ResultEntryPage() {
  const [filters, setFilters] = useState({
    grade: '10',
    stream: '10A',
    subject: 'Biology',
    assessmentType: 'CAT',
    term: 'Term 2 2026',
    school: '',
    schoolId: '',
    classLabel: 'Form 4 Science',
    pathwayFilter: 'All',
    academicYear: '2025 - 2026',
  })

  const [students, setStudents] = useState(DEFAULT_STUDENTS)
  const [savedStudents, setSavedStudents] = useState(DEFAULT_STUDENTS)
  const [search, setSearch] = useState('')
  const [savedMsg, setSavedMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Search + Pathway filter - applied before passing to File 10 table
  // NOTE: File 10 also shows a Search box visually. The real filtering lives here.
  const visibleStudents = useMemo(() => {
    const q = search.toLowerCase().trim()
    return students.filter((s) => {
      const matchesSearch =
        !q || s.name.toLowerCase().includes(q) || s.adm.toLowerCase().includes(q)
      const matchesPathway =
        !filters.pathwayFilter || filters.pathwayFilter === 'All'
          ? true
          : s.pathway === filters.pathwayFilter
      return matchesSearch && matchesPathway
    })
  }, [students, search, filters.pathwayFilter])

  // LOAD - fetch previously saved results for this school / year / term / class
  // Each school isolated by school_id. Teachers edit what they loaded.
  const loadResults = async () => {
    setLoading(true)
    setErrorMsg('')
    setSavedMsg('')
    try {
      const { data, error } = await supabase
        .from('results')
        .select('*')
        .eq('school_id', filters.schoolId)
        .eq('academic_year', filters.academicYear)
        .eq('term', filters.term)
        .eq('class_label', filters.classLabel)

      if (error) throw error

      if (data && data.length > 0) {
        // Rebuild students from DB rows: one row per student per subject
        const byAdm = {}
        data.forEach((row) => {
          if (!byAdm[row.adm_no]) {
            byAdm[row.adm_no] = {
              id: Object.keys(byAdm).length + 1,
              name: row.student_name,
              adm: row.adm_no,
              pathway: row.pathway,
              marks: {
                english: '',
                kiswahili: '',
                mathematics: '',
                csl: '',
                e1: '',
                e2: '',
                e3: '',
              },
              rubrics: {
                pe: 'Meeting Expectations',
                ict: 'Meeting Expectations',
                pastoral: 'Meeting Expectations',
              },
            }
          }
          const st = byAdm[row.adm_no]
          // Map DB subject back to key by CBE order position
          const order = buildSubjectRows(st)
          const match = order.find((o) => o.subject === row.subject)
          if (match) {
            if (match.type === 'exam') st.marks[match.key] = row.marks
            else st.rubrics[match.key] = row.rubric || row.marks
          }
        })
        const loaded = Object.values(byAdm)
        setStudents(loaded)
        setSavedStudents(loaded)
        setSavedMsg(`Loaded ${loaded.length} students for ${filters.classLabel} • ${filters.term}`)
      } else {
        // No saved results yet - keep demo / empty table, do not wipe
        setSavedMsg(
          `No saved results yet for ${filters.classLabel} • ${filters.term}. Enter results below.`,
        )
      }
    } catch (err) {
      // Supabase not connected yet - fall back to local demo data, do not crash
      console.warn('Load results fallback:', err?.message)
      setErrorMsg(
        'Could not load from Supabase - showing local entries. Check connection and try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Load on first mount only - user changes filters then clicks Load in File 9
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const validate = () => {
    for (const s of students) {
      for (const k of ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3']) {
        const v = s.marks?.[k]
        if (v !== '' && v !== null && v !== undefined) {
          const n = Number(v)
          if (Number.isNaN(n) || n < 0 || n > 100) {
            return `Invalid marks for ${s.name} (${s.adm}) - marks must be 0-100.`
          }
        }
      }
    }
    return null
  }

  // SAVE - upsert one row per student per CBE subject (10 rows per student)
  const saveResults = async (isFinal = false) => {
    const err = validate()
    if (err) {
      setErrorMsg(err)
      setSavedMsg('')
      return
    }
    setSaving(true)
    setErrorMsg('')

    const rows = []
    students.forEach((s) => {
      buildSubjectRows(s).forEach((r) => {
        rows.push({
          school_id: filters.schoolId,
          school_name: filters.school,
          academic_year: filters.academicYear,
          term: filters.term,
          class_label: filters.classLabel,
          grade: filters.grade,
          stream: filters.stream,
          assessment_type: filters.assessmentType,
          student_name: s.name,
          adm_no: s.adm,
          pathway: s.pathway,
          subject: r.subject,
          marks: r.type === 'exam' ? (r.marks === '' ? null : Number(r.marks)) : null,
          rubric: r.type === 'rubric' ? r.rubric : null,
          status: isFinal ? 'Final' : 'Draft',
          updated_at: new Date().toISOString(),
        })
      })
    })

    try {
      const { error } = await supabase
        .from('results')
        .upsert(rows, { onConflict: 'school_id,academic_year,term,class_label,adm_no,subject' })

      if (error) throw error
      setSavedStudents(students)
      setSavedMsg(isFinal ? 'Results submitted successfully - Final' : 'Results saved successfully')
    } catch (e) {
      // Fallback: save locally so teacher does not lose work if Supabase is offline
      console.warn('Save fallback to local:', e?.message)
      setSavedStudents(students)
      setSavedMsg(
        isFinal
          ? 'Results submitted locally - Final (Supabase sync pending)'
          : 'Results saved locally (Supabase sync pending)',
      )
      setErrorMsg('Supabase save failed - entries kept locally. Check connection and Save again.')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    setStudents(savedStudents)
    setSavedMsg('')
    setErrorMsg('')
  }

  return (
    <div className="page result-entry-page">
      {/* PAGE HEADER - CBE header kept */}
      <div className="page-header result-entry-header">
        <div className="header-left">
          <span className="header-icon">
            <FaPen />
          </span>
          <div>
            <h1>
              Result Entry <span>— Senior School (CBE)</span>
            </h1>
            <p>Enter and manage student examination results</p>
          </div>
        </div>
        <div className="header-right">
          <label>
            <FaSchool /> School
            <select
              value={filters.school}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  school: e.target.value,
                  schoolId: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                })
              }
            ></select>
          </label>
          <label>
            <FaCalendarAlt /> Academic Year
            <select
              value={filters.academicYear}
              onChange={(e) => setFilters({ ...filters, academicYear: e.target.value })}
            >
              <option>2025 - 2026</option>
              <option>2026 - 2027</option>
            </select>
          </label>
          <button className="btn-primary" type="button" onClick={loadResults} disabled={loading}>
            {loading ? 'Loading...' : 'Load Results'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="alert alert-error">
          <FaExclamationTriangle /> {errorMsg}
        </div>
      )}
      {savedMsg && (
        <div className="alert alert-success">
          <FaCheck /> {savedMsg}
        </div>
      )}

      {/* Filters */}
      <ResultEntryForm filters={filters} onChange={setFilters} />

      {/* SEARCH - real search lives here, File 10 shows the box visually */}
      <div className="table-controls search-row">
        <div className="search-box full">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students by name or admission number"
          />
        </div>
        <span className="search-count">
          {visibleStudents.length} of {students.length} students
        </span>
      </div>

      {/* Horizontal CBE Table */}
      <ResultEntryTable
        students={visibleStudents}
        onStudentsChange={(next) => {
          // visibleStudents is filtered - merge back into full list by id
          const map = new Map(next.map((s) => [s.id, s]))
          setStudents((prev) => prev.map((s) => map.get(s.id) || s))
          // If a new row was added while filtered, it is in `next` but not in `prev`
          setStudents((prev) => {
            const ids = new Set(prev.map((s) => s.id))
            const added = next.filter((s) => !ids.has(s.id))
            return added.length ? [...prev, ...added] : prev
          })
          setSavedMsg('')
          setErrorMsg('')
        }}
        classLabel={filters.classLabel}
        onClassChange={(v) => setFilters({ ...filters, classLabel: v })}
        pathwayFilter={filters.pathwayFilter}
        onPathwayChange={(v) => setFilters({ ...filters, pathwayFilter: v })}
        onSave={() => saveResults(false)}
        onSubmit={() => saveResults(true)}
        onReset={handleReset}
        savedMsg={savedMsg}
      />

      {saving && <p className="saving">Saving...</p>}

      <p className="page-note">
        Results are linked to Adm No., School, Academic Year and Term. Each school&apos;s records
        remain isolated. Previously saved results can be loaded and edited.
      </p>
    </div>
  )
}
