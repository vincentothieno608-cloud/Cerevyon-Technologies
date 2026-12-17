import { useEffect, useState } from 'react'
import TeacherTable from '../../../../components/academics/timetable/TeacherTable'
import { classApi, subjectApi, teacherApi } from '../../../../services/timetable.service'

export default function TeachersModule() {
  const [teachers, setTeachers] = useState([])
  const [staffDirectory, setStaffDirectory] = useState([])
  const [classes, setClasses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [allocations, setAllocations] = useState([])
  const [linkingId, setLinkingId] = useState(null)
  const [selectedStaffId, setSelectedStaffId] = useState('')
  const [allocationForm, setAllocationForm] = useState({
    teacherId: '',
    classId: '',
    subjectCode: '',
  })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      teacherApi.list(),
      teacherApi.staffDirectory(),
      classApi.list(),
      subjectApi.list(),
      teacherApi.allocations(),
    ])
      .then(([teacherRows, staffRows, classRows, subjectRows, allocationRows]) => {
        if (!active) return
        setTeachers(teacherRows)
        setStaffDirectory(staffRows)
        setClasses(classRows)
        setSubjects(subjectRows)
        setAllocations(allocationRows)
        setAllocationForm((current) => ({
          teacherId: current.teacherId || teacherRows.find((teacher) => teacher.staff_id)?.id || '',
          classId: current.classId || classRows[0]?.id || '',
          subjectCode: current.subjectCode || subjectRows[0]?.code || '',
        }))
      })
      .catch((loadError) => {
        if (active)
          setError(
            loadError instanceof Error ? loadError.message : 'Could not load teacher accounts.',
          )
      })
    return () => {
      active = false
    }
  }, [])

  async function linkTeacher(teacher, staffId) {
    setError('')
    setMessage('')
    setLinkingId(teacher.id)
    try {
      const updated = await teacherApi.update(teacher.id, { staff_id: staffId })
      setTeachers((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      setMessage(`${updated.full_name} account link saved.`)
    } catch (linkError) {
      setError(
        linkError instanceof Error ? linkError.message : 'Could not save teacher account link.',
      )
    } finally {
      setLinkingId(null)
    }
  }

  async function addLinkedTeacher(event) {
    event.preventDefault()
    const staff = staffDirectory.find((item) => item.id === selectedStaffId)
    if (!staff) return
    setError('')
    setMessage('')
    setLinkingId('new')
    try {
      const teacher = await teacherApi.create({
        full_name: staff.full_name,
        code: staff.staff_id,
        subjects: [],
        staff_id: staff.id,
      })
      setTeachers((current) => [...current, teacher])
      setAllocationForm((current) => ({ ...current, teacherId: teacher.id }))
      setSelectedStaffId('')
      setMessage(`${teacher.full_name} is now linked to the timetable.`)
    } catch (createError) {
      setError(
        createError instanceof Error ? createError.message : 'Could not add the linked teacher.',
      )
    } finally {
      setLinkingId(null)
    }
  }

  async function saveAllocation(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      const allocation = await teacherApi.saveAllocation({
        teacher_id: allocationForm.teacherId,
        class_id: allocationForm.classId,
        subject_code: allocationForm.subjectCode,
      })
      setAllocations((current) => [
        ...current.filter((item) => item.id !== allocation.id),
        allocation,
      ])
      setMessage('Teacher class and subject assignment saved.')
    } catch (allocationError) {
      setError(
        allocationError instanceof Error
          ? allocationError.message
          : 'Could not save this assignment.',
      )
    }
  }

  const unlinkedStaff = staffDirectory.filter(
    (staff) => !teachers.some((teacher) => teacher.staff_id === staff.id),
  )
  const linkedTeachers = teachers.filter((teacher) => teacher.staff_id)

  return (
    <div>
      {error && (
        <p className="tt-info" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="tt-info" role="status">
          {message}
        </p>
      )}
      <section className="tt-card">
        <h3>Link a teacher account</h3>
        <form onSubmit={addLinkedTeacher} className="tt-row-between">
          <label>
            Approved teacher account
            <select
              className="tt-input"
              value={selectedStaffId}
              onChange={(event) => setSelectedStaffId(event.target.value)}
              required
            >
              <option value="">Select a teacher account</option>
              {unlinkedStaff.map((staff) => (
                <option key={staff.id} value={staff.id}>
                  {staff.full_name} ({staff.staff_id})
                </option>
              ))}
            </select>
          </label>
          <button
            className="tt-btn"
            type="submit"
            disabled={!selectedStaffId || linkingId === 'new'}
          >
            {linkingId === 'new' ? 'Linking...' : 'Add linked teacher'}
          </button>
        </form>
        {!unlinkedStaff.length && (
          <p className="tt-info">No unlinked, approved teacher accounts are available.</p>
        )}
      </section>
      <TeacherTable
        rows={teachers}
        staffDirectory={staffDirectory}
        linkingId={linkingId}
        onLink={linkTeacher}
      />
      <section className="tt-card">
        <h3>Assign teacher to a class and subject</h3>
        <form onSubmit={saveAllocation} className="tt-row-between">
          <label>
            Teacher account
            <select
              className="tt-input"
              value={allocationForm.teacherId}
              onChange={(event) =>
                setAllocationForm((current) => ({ ...current, teacherId: event.target.value }))
              }
              required
            >
              <option value="">Select a linked teacher</option>
              {linkedTeachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.full_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Class
            <select
              className="tt-input"
              value={allocationForm.classId}
              onChange={(event) =>
                setAllocationForm((current) => ({ ...current, classId: event.target.value }))
              }
              required
            >
              <option value="">Select a class</option>
              {classes.map((classItem) => (
                <option key={classItem.id} value={classItem.id}>
                  {classItem.grade} {classItem.stream_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Subject
            <select
              className="tt-input"
              value={allocationForm.subjectCode}
              onChange={(event) =>
                setAllocationForm((current) => ({ ...current, subjectCode: event.target.value }))
              }
              required
            >
              <option value="">Select a subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.code}>
                  {subject.name} ({subject.code})
                </option>
              ))}
            </select>
          </label>
          <button
            className="tt-btn"
            type="submit"
            disabled={!linkedTeachers.length || !classes.length || !subjects.length}
          >
            Save assignment
          </button>
        </form>
        {allocations.length > 0 && (
          <ul>
            {allocations.map((allocation) => {
              const teacher = teachers.find((item) => item.id === allocation.teacher_id)
              const classItem = classes.find((item) => item.id === allocation.class_id)
              return (
                <li key={allocation.id}>
                  {teacher?.full_name || 'Teacher'} —{' '}
                  {classItem ? `${classItem.grade} ${classItem.stream_name}` : 'Class'} —{' '}
                  {allocation.subject_code}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
