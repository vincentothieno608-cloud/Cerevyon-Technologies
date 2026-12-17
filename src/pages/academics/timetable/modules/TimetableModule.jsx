import { useEffect, useState } from 'react'
import { useTimetable } from '../../../../context/academics/timetable/TimetableContext'
import { printPage } from '../../../../utils/print'
import TimetableList from '../../../../components/academics/timetable/TimetableList'
import TimetableControlBar from '../../../../components/academics/timetable/TimetableControlBar'
import MasterGrid, {
  TIMETABLE_STREAMS,
} from '../../../../components/academics/timetable/MasterGrid'
import ClassTimetableView from '../../../../components/academics/timetable/ClassTimetableView'
import TeacherTimetableView from '../../../../components/academics/timetable/TeacherTimetableView'
import RoomTimetableView, {
  TIMETABLE_ROOMS,
} from '../../../../components/academics/timetable/RoomTimetableView'
import UnplacedReportModal from '../../../../components/academics/timetable/UnplacedReportModal'
import CreateTimetableModal from '../../../../components/academics/timetable/CreateTimetableModal'
import {
  classApi,
  subjectApi,
  teacherApi,
  timetableApi,
} from '../../../../services/timetable.service'

function isPersistedTimetableId(id) {
  return (
    typeof id === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  )
}

function getValue(entry, ...keys) {
  if (!entry || typeof entry !== 'object') return ''
  return keys.map((key) => entry[key]).find(Boolean) || ''
}

function isLocked(entry) {
  return Boolean(entry && (entry.isLocked || entry.is_locked))
}

function formatTimetableRecord(record) {
  const activeDays = Array.isArray(record.active_days)
    ? record.active_days.map((day) => day.slice(0, 3)).join(', ')
    : 'Mon-Fri'
  const updatedAt = record.updated_at ? Date.parse(record.updated_at) : NaN
  return {
    ...record,
    term: record.term || 'Term 1 - 2026',
    days: record.days || activeDays,
    updated: Number.isNaN(updatedAt) ? 'Today' : new Date(updatedAt).toLocaleDateString(),
  }
}

function mapEntriesToGrid(entries, classes, teachers) {
  const classesById = new Map(classes.map((item) => [item.id, item]))
  const teachersById = new Map(teachers.map((item) => [item.id, item]))
  const grid = {}

  entries.forEach((entry) => {
    const classRecord = classesById.get(entry.class_id)
    if (!classRecord || !classRecord.stream_name || !entry.day || !entry.lesson_number) return
    const teacher = teachersById.get(entry.teacher_id)
    const key = `${classRecord.stream_name}|${entry.day}-${entry.lesson_number}`
    grid[key] = {
      stream: classRecord.stream_name,
      day: entry.day,
      lesson: entry.lesson_number,
      subject: entry.subject_code,
      teacher: teacher ? `${teacher.full_name} (${teacher.code})` : '',
      room: entry.room || classRecord.home_classroom || '',
      isLocked: Boolean(entry.is_locked),
      isCombined: Boolean(entry.is_combined),
    }
  })

  return grid
}

const DEFAULT_TIMETABLE = null

function findClashes(entries) {
  const slots = new Map()
  const clashes = []

  entries.forEach((entry) => {
    const subject = getValue(entry, 'subject', 'subject_code', 'Subject')
    const day = getValue(entry, 'day', 'Day')
    const lesson = getValue(entry, 'lesson', 'lesson_number', 'Lesson')
    if (!entry || !subject || !day || !lesson) return
    const slot = `${day}-${lesson}`
    const occupied = slots.get(slot) || []
    const teacher = String(getValue(entry, 'teacher', 'teacher_name', 'Teacher'))
      .trim()
      .toLowerCase()
    const room = String(getValue(entry, 'room', 'Room'))
      .trim()
      .toLowerCase()

    occupied.forEach((other) => {
      if (
        teacher &&
        teacher ===
          String(getValue(other, 'teacher', 'teacher_name', 'Teacher'))
            .trim()
            .toLowerCase()
      ) {
        clashes.push({
          type: 'Teacher conflict',
          message: `${getValue(entry, 'teacher', 'teacher_name', 'Teacher')} is assigned twice on ${day}, lesson ${lesson}.`,
        })
      }
      if (
        room &&
        room ===
          String(getValue(other, 'room', 'Room'))
            .trim()
            .toLowerCase()
      ) {
        clashes.push({
          type: 'Room conflict',
          message: `${getValue(entry, 'room', 'Room')} is booked twice on ${day}, lesson ${lesson}.`,
        })
      }
    })

    slots.set(slot, [...occupied, entry])
  })

  return clashes
}

function buildViewData(entries, matches, details) {
  const data = {}
  entries.filter(matches).forEach((entry) => {
    const day = getValue(entry, 'day', 'Day')
    const lesson = getValue(entry, 'lesson', 'lesson_number', 'Lesson')
    if (!day || !lesson) return
    data[`${day}-${lesson}`] = details(entry).filter(Boolean).join(' · ')
  })
  return data
}

export default function TimetablesModule() {
  const { showTimetableManager, setShowTimetableManager } = useTimetable()
  const [list, setList] = useState([])
  const [selected, setSelected] = useState(null)
  const [view, setView] = useState('Master Timetable')
  const [showCreate, setShowCreate] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('info')
  const [gridData, setGridData] = useState({})
  const [selectedCell, setSelectedCell] = useState(null)
  const [swapFeedback, setSwapFeedback] = useState(null)
  const [report, setReport] = useState({ unplaced: [], clashes: [] })
  const [isGenerating, setIsGenerating] = useState(false)
  const entries = Object.values(gridData)
  const teacherNames = Array.from(
    new Set(
      entries.map((entry) => getValue(entry, 'teacher', 'teacher_name', 'Teacher')).filter(Boolean),
    ),
  )
  const roomNames = Array.from(
    new Set([
      ...TIMETABLE_ROOMS,
      ...entries.map((entry) => getValue(entry, 'room', 'Room')).filter(Boolean),
    ]),
  )

  useEffect(() => {
    let active = true
    timetableApi
      .list()
      .then((records) => {
        if (!active || !Array.isArray(records) || !records.length) return
        setList(records.map(formatTimetableRecord))
        setMessage('')
      })
      .catch((error) => {
        if (!active) return
        setMessageType('warning')
        setMessage(
          `Could not load saved timetables: ${error instanceof Error ? error.message : 'Unexpected server error.'}`,
        )
      })
    return () => {
      active = false
    }
  }, [])

  const handleOpenTimetable = async (timetable) => {
    setShowTimetableManager(false)
    setSelected(timetable)
    setView('Master Timetable')
    setGridData({})
    setSelectedCell(null)
    setSwapFeedback(null)
    setMessage('')
    if (!isPersistedTimetableId(timetable.id)) return

    try {
      const [savedEntries, classes, teachers] = await Promise.all([
        timetableApi.entries(timetable.id),
        classApi.list(),
        teacherApi.list(),
      ])
      setGridData(mapEntriesToGrid(savedEntries, classes, teachers))
    } catch (error) {
      setMessageType('warning')
      setMessage(
        `Could not load timetable entries: ${error instanceof Error ? error.message : 'Unexpected server error.'}`,
      )
    }
  }

  const handleDuplicateTimetable = async (timetable) => {
    if (!isPersistedTimetableId(timetable.id)) {
      setList((current) => [
        {
          ...timetable,
          id: Date.now(),
          title: `${timetable.title} (Copy)`,
          status: 'Draft',
          updated: 'Now',
        },
        ...current,
      ])
      return
    }
    try {
      const duplicate = await timetableApi.duplicate(timetable.id)
      setList((current) => [formatTimetableRecord(duplicate), ...current])
    } catch (error) {
      setMessageType('warning')
      setMessage(
        `Could not duplicate timetable: ${error instanceof Error ? error.message : 'Unexpected server error.'}`,
      )
    }
  }

  const handleDeleteTimetable = async (timetable) => {
    if (isPersistedTimetableId(timetable.id)) {
      try {
        await timetableApi.remove(timetable.id)
      } catch (error) {
        setMessageType('warning')
        setMessage(
          `Could not delete timetable: ${error instanceof Error ? error.message : 'Unexpected server error.'}`,
        )
        return
      }
    }
    setList((current) => current.filter((item) => item.id !== timetable.id))
    if (selected && selected.id === timetable.id) {
      setSelected(null)
      setGridData({})
    }
  }

  const handleGenerate = async () => {
    if (!selected) {
      setMessageType('warning')
      setMessage('Create or select a timetable before generating.')
      return
    }
    setIsGenerating(true)
    setMessageType('info')
    setMessage('Checking timetable configuration...')

    try {
      const [classes, subjects, teachers, allocations] = await Promise.all([
        classApi.list(),
        subjectApi.list(),
        teacherApi.list(),
        teacherApi.allocations(),
      ])

      if (!classes.length || !subjects.length || !teachers.length || !allocations.length) {
        setMessageType('warning')
        setMessage(
          'Cannot generate yet: add classes, subjects, teachers, and teacher allocations from the sidebar first.',
        )
        return
      }

      let timetableId = selected.id
      let timetableStatus = selected.status
      if (!isPersistedTimetableId(timetableId)) {
        const created = await timetableApi.create({ title: selected.title, term: selected.term })
        if (!created || !created.id) throw new Error('The saved timetable did not return an ID.')
        timetableId = created.id
        timetableStatus = created.status || 'Draft'
        const persisted = { ...selected, id: timetableId, status: timetableStatus }
        setSelected(persisted)
        setList((current) => current.map((item) => (item === selected ? persisted : item)))
      }

      const result = await timetableApi.generate(timetableId)
      const savedEntries = await timetableApi.entries(timetableId)
      const generatedGrid = mapEntriesToGrid(savedEntries, classes, teachers)

      setGridData(generatedGrid)
      setSelectedCell(null)
      setSwapFeedback(null)
      setReport({
        unplaced: result.unplaced || [],
        clashes: result.clashes || [],
      })
      const status = Object.keys(generatedGrid).length ? 'Generated' : timetableStatus
      const updatedSelection = { ...selected, id: timetableId, status }
      setSelected(updatedSelection)
      setList((current) =>
        current.map((item) => (item.id === timetableId ? updatedSelection : item)),
      )
      setMessageType(Object.keys(generatedGrid).length ? 'info' : 'warning')
      setMessage(`Generation finished: ${Object.keys(generatedGrid).length} lesson(s) placed.`)
      setShowReport(true)
    } catch (error) {
      setMessageType('warning')
      setMessage(
        `Could not generate timetable: ${error instanceof Error ? error.message : 'Unexpected server error.'}`,
      )
    } finally {
      setIsGenerating(false)
    }
  }

  const handleClear = async () => {
    let persistenceError = null
    const isPersisted = isPersistedTimetableId(selected && selected.id)
    if (isPersisted) {
      try {
        await timetableApi.clear(selected.id)
      } catch (error) {
        persistenceError = error
      }
    }
    const lockedEntries = Object.fromEntries(
      Object.entries(gridData).filter(([, entry]) => isLocked(entry)),
    )
    setGridData(lockedEntries)
    setSelectedCell(null)
    setSwapFeedback(null)
    setMessageType(persistenceError ? 'warning' : 'info')
    setMessage(
      persistenceError
        ? `Cleared this view, but could not clear the saved timetable: ${persistenceError instanceof Error ? persistenceError.message : 'Unexpected server error.'}`
        : 'Cleared all unlocked lessons. Locked lessons were kept.',
    )
    if (isPersisted && !persistenceError) {
      const clearedTimetable = { ...selected, status: 'Draft' }
      setSelected(clearedTimetable)
      setList((current) =>
        current.map((item) => (item.id === clearedTimetable.id ? clearedTimetable : item)),
      )
    }
  }

  const handleValidate = async () => {
    let clashes
    try {
      if (!Object.keys(gridData).length && isPersistedTimetableId(selected && selected.id)) {
        const result = await timetableApi.validate(selected.id)
        clashes = result.clashes || []
      } else {
        clashes = findClashes(Object.values(gridData))
      }
    } catch (error) {
      setMessageType('warning')
      setMessage(
        `Could not validate timetable: ${error instanceof Error ? error.message : 'Unexpected server error.'}`,
      )
      return
    }
    setReport({ unplaced: [], clashes })
    setMessageType(clashes.length ? 'warning' : 'info')
    setMessage(
      clashes.length
        ? `Validation found ${clashes.length} clash(es).`
        : 'Validation complete: no teacher or room clashes found.',
    )
    setShowReport(true)
  }

  const handleExport = () => {
    setMessageType('info')
    setMessage('Choose Save as PDF in the print dialog to download this timetable.')
    printPage({ size: 'A3 landscape', margin: '8mm' })
  }

  const handleCellClick = (cell) => {
    if (!selectedCell) {
      setSelectedCell(cell)
      setSwapFeedback(null)
      setMessageType('info')
      setMessage(
        `Selected ${cell.stream}, ${cell.day}, lesson ${cell.lesson}. Select another cell in this stream to swap.`,
      )
      return
    }

    if (selectedCell.key === cell.key) {
      setSelectedCell(null)
      setSwapFeedback(null)
      setMessageType('info')
      setMessage('Lesson selection cleared.')
      return
    }

    if (selectedCell.stream !== cell.stream) {
      setSelectedCell(cell)
      setSwapFeedback(null)
      setMessageType('warning')
      setMessage('Swaps are limited to the same stream. The new cell is selected.')
      return
    }

    const firstEntry = gridData[selectedCell.key]
    const secondEntry = gridData[cell.key]
    if (!firstEntry && !secondEntry) {
      setSelectedCell(cell)
      setSwapFeedback(null)
      setMessageType('warning')
      setMessage('Both selected cells are empty. Select a lesson before swapping.')
      return
    }
    if (isLocked(firstEntry) || isLocked(secondEntry)) {
      setSwapFeedback({ keys: [selectedCell.key, cell.key], valid: false })
      setMessageType('warning')
      setMessage('A locked lesson cannot be moved. Unlock it first.')
      return
    }

    const excluded = new Set([selectedCell.key, cell.key])
    const conflicts = []
    ;[
      { entry: firstEntry, destination: cell },
      { entry: secondEntry, destination: selectedCell },
    ].forEach(({ entry, destination }) => {
      if (!entry) return
      const teacher = String(getValue(entry, 'teacher', 'teacher_name', 'Teacher'))
        .trim()
        .toLowerCase()
      const room = String(getValue(entry, 'room', 'Room') || destination.room)
        .trim()
        .toLowerCase()
      Object.entries(gridData).forEach(([key, other]) => {
        if (excluded.has(key) || !other) return
        const otherDay = other.day || other.Day
        const otherLesson = Number(other.lesson || other.lesson_number || other.Lesson)
        if (otherDay !== destination.day || otherLesson !== destination.lesson) return
        if (
          teacher &&
          teacher ===
            String(getValue(other, 'teacher', 'teacher_name', 'Teacher'))
              .trim()
              .toLowerCase()
        ) {
          conflicts.push('teacher')
        }
        const otherRoom = String(getValue(other, 'room', 'Room'))
          .trim()
          .toLowerCase()
        if (room && otherRoom && room === otherRoom) conflicts.push('room')
      })
    })

    if (conflicts.length) {
      setSwapFeedback({ keys: [selectedCell.key, cell.key], valid: false })
      setMessageType('warning')
      setMessage(
        `Swap blocked: it would create a ${Array.from(new Set(conflicts)).join(' and ')} conflict.`,
      )
      return
    }

    setGridData((current) => {
      const next = { ...current }
      if (secondEntry) {
        next[selectedCell.key] = {
          ...secondEntry,
          stream: cell.stream,
          day: selectedCell.day,
          lesson: selectedCell.lesson,
        }
      } else {
        delete next[selectedCell.key]
      }
      if (firstEntry) {
        next[cell.key] = { ...firstEntry, stream: cell.stream, day: cell.day, lesson: cell.lesson }
      } else {
        delete next[cell.key]
      }
      return next
    })
    setSwapFeedback({ keys: [selectedCell.key, cell.key], valid: true })
    setSelectedCell(null)
    setMessageType('info')
    setMessage(`Swapped lessons in ${cell.stream}.`)
  }

  const handleLock = () => {
    if (!selectedCell || !gridData[selectedCell.key]) {
      setMessageType('warning')
      setMessage('Select an assigned lesson before locking or unlocking it.')
      return
    }
    const entry = gridData[selectedCell.key]
    const nextLocked = !isLocked(entry)
    setGridData((current) => ({
      ...current,
      [selectedCell.key]: { ...entry, isLocked: nextLocked },
    }))
    setMessageType('info')
    setMessage(nextLocked ? 'Selected lesson locked.' : 'Selected lesson unlocked.')
  }

  return (
    <div>
      {showTimetableManager ? (
        <>
          <TimetableList
            list={list}
            onCreate={() => setShowCreate(true)}
            onOpen={handleOpenTimetable}
            onDuplicate={handleDuplicateTimetable}
            onDelete={handleDeleteTimetable}
          />
          {message && messageType === 'warning' && <p className="tt-warning">{message}</p>}
        </>
      ) : (
        <>
          {message && !selected && (
            <p className={messageType === 'warning' ? 'tt-warning' : 'tt-info'}>{message}</p>
          )}

          {selected && (
            <>
              <TimetableControlBar
                title={selected.title}
                school=""
                term="Term 1 / 2026"
                status={selected.status}
                streamCount={TIMETABLE_STREAMS.length}
                onGenerate={handleGenerate}
                onClear={handleClear}
                onValidate={handleValidate}
                onExport={handleExport}
                onDuplicate={() =>
                  setList([
                    {
                      ...selected,
                      id: Date.now(),
                      title: selected.title + ' (Copy)',
                      status: 'Draft',
                    },
                    ...list,
                  ])
                }
                onLock={handleLock}
                isGenerating={isGenerating}
              />
              {message && (
                <p className={messageType === 'warning' ? 'tt-warning' : 'tt-info'}>{message}</p>
              )}

              <div className="tt-tabs">
                {[
                  'Master Timetable',
                  'Class / Stream Timetables',
                  'Teacher Timetables',
                  'Room / Lab Timetables',
                ].map((v) => (
                  <button
                    key={v}
                    className={view === v ? 'tt-tab active' : 'tt-tab'}
                    onClick={() => setView(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>

              {view === 'Master Timetable' && (
                <MasterGrid
                  data={gridData}
                  onCellClick={handleCellClick}
                  selectedCell={selectedCell?.key}
                  swapFeedback={swapFeedback}
                />
              )}
              {view === 'Class / Stream Timetables' && (
                <ClassTimetableView
                  className=""
                  streams={TIMETABLE_STREAMS.map((stream) => stream.name)}
                  data={(stream) =>
                    buildViewData(
                      entries,
                      (entry) => getValue(entry, 'stream', 'Stream') === stream,
                      (entry) => [
                        getValue(entry, 'subject', 'subject_code', 'Subject'),
                        getValue(entry, 'teacher', 'teacher_name', 'Teacher'),
                        getValue(entry, 'room', 'Room'),
                      ],
                    )
                  }
                  onCellClick={(day, lesson, value) => {
                    setMessageType('info')
                    setMessage(`${day}, lesson ${lesson}: ${value}`)
                  }}
                />
              )}
              {view === 'Teacher Timetables' && (
                <TeacherTimetableView
                  teacher={teacherNames[0] || ''}
                  teachers={teacherNames}
                  data={(teacher) =>
                    buildViewData(
                      entries,
                      (entry) => getValue(entry, 'teacher', 'teacher_name', 'Teacher') === teacher,
                      (entry) => [
                        getValue(entry, 'subject', 'subject_code', 'Subject'),
                        getValue(entry, 'stream', 'Stream'),
                        getValue(entry, 'room', 'Room'),
                      ],
                    )
                  }
                />
              )}
              {view === 'Room / Lab Timetables' && (
                <RoomTimetableView
                  room={roomNames.includes('Biology Lab') ? 'Biology Lab' : roomNames[0]}
                  rooms={roomNames}
                  data={(room) =>
                    buildViewData(
                      entries,
                      (entry) => getValue(entry, 'room', 'Room') === room,
                      (entry) => [
                        getValue(entry, 'subject', 'subject_code', 'Subject'),
                        getValue(entry, 'stream', 'Stream'),
                        getValue(entry, 'teacher', 'teacher_name', 'Teacher'),
                      ],
                    )
                  }
                />
              )}
            </>
          )}
        </>
      )}

      {showCreate && (
        <CreateTimetableModal
          onClose={() => setShowCreate(false)}
          onCreate={(t) => {
            setList([{ id: Date.now(), ...t, status: 'Draft', updated: 'Now' }, ...list])
            setShowCreate(false)
          }}
        />
      )}

      {showReport && (
        <UnplacedReportModal
          onClose={() => setShowReport(false)}
          unplaced={report.unplaced}
          clashes={report.clashes}
        />
      )}
    </div>
  )
}
