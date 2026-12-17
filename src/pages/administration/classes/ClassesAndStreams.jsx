import React, { useEffect, useState } from 'react'
import {
  getClasses,
  getStreams,
  getSubjects,
  createSubject,
  deleteSubject,
  setClassStreams,
  moveLearners,
} from '../../../services/administrationService'
import { useToast } from '../../../context/ToastContext'
import { useConfirm } from '../../../context/ConfirmContext'
export default function ClassesAndStreams() {
  const toast = useToast()
  const { confirm } = useConfirm()
  const [classes, setClasses] = useState([])
  const [streams, setStreams] = useState([])
  const [subjects, setSubjects] = useState([])
  const [newSubject, setNewSubject] = useState('')
  const [move, setMove] = useState({ fromClass: '', fromStream: '', toClass: '', toStream: '' })
  const load = async () => {
    setClasses(await getClasses())
    setStreams(await getStreams())
    setSubjects(await getSubjects())
  }
  useEffect(() => {
    load()
  }, [])
  const toggle = async (cls, streamId, checked) => {
    if (!checked && cls.grade === '10' && streams.find((s) => s.id === streamId)?.name === 'East') {
      toast.error('Move the 12 learners out of Grade 10 East first')
      return
    }
    const current = cls.class_streams?.map((cs) => cs.stream_id) || []
    const next = checked ? [...current, streamId] : current.filter((id) => id !== streamId)
    try {
      await setClassStreams(cls.id, next)
      load()
    } catch (e) {
      toast.error(e.message)
    }
  }
  const doMove = async (e) => {
    e.preventDefault()
    const ok = await confirm({
      title: 'Move learners?',
      message: 'Move all active learners from the selected stream?',
      confirmLabel: 'Move',
    })
    if (!ok) return
    const n = await moveLearners(move.fromClass, move.fromStream, move.toClass, move.toStream)
    if (n) toast.success(`${n} learners moved`)
    load()
  }
  return (
    <div>
      <h3>Classes & Streams — Tick which streams each class has</h3>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Class</th>
            {streams.map((s) => (
              <th key={s.id}>{s.name}</th>
            ))}
            <th>Streams</th>
          </tr>
        </thead>
        <tbody>
          {classes.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td>
              {streams.map((s) => {
                const has = c.class_streams?.some((cs) => cs.stream_id === s.id)
                return (
                  <td key={s.id}>
                    <input
                      type="checkbox"
                      checked={has}
                      onChange={(e) => toggle(c, s.id, e.target.checked)}
                    />
                  </td>
                )
              })}
              <td>{c.class_streams?.length || 0} streams</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Subjects</h3>
      <div className="admin-toolbar">
        <input
          placeholder="New subject"
          value={newSubject}
          onChange={(e) => setNewSubject(e.target.value)}
        />
        <button
          className="btn-primary"
          onClick={async () => {
            if (!newSubject.trim()) return
            await createSubject(newSubject)
            setNewSubject('')
            load()
          }}
        >
          Add Subject
        </button>
      </div>
      <ul>
        {subjects.map((s) => (
          <li key={s.id}>
            {s.name}{' '}
            <button
              onClick={async () => {
                const ok = await confirm({
                  title: 'Delete subject?',
                  message: `Delete "${s.name}"?`,
                  confirmLabel: 'Delete',
                  danger: true,
                })
                if (!ok) return
                await deleteSubject(s.id)
                load()
              }}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
      <h3>Move / Promote Learners</h3>
      <form className="assign-form" onSubmit={doMove}>
        <select
          required
          value={move.fromClass}
          onChange={(e) => setMove({ ...move, fromClass: e.target.value })}
        >
          <option value="">From Class</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          required
          value={move.fromStream}
          onChange={(e) => setMove({ ...move, fromStream: e.target.value })}
        >
          <option value="">From Stream</option>
          {streams.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          required
          value={move.toClass}
          onChange={(e) => setMove({ ...move, toClass: e.target.value })}
        >
          <option value="">To Class</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          required
          value={move.toStream}
          onChange={(e) => setMove({ ...move, toStream: e.target.value })}
        >
          <option value="">To Stream</option>
          {streams.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button className="btn-primary" type="submit">
          Move All Active Learners
        </button>
      </form>
      <p className="hint">Example: Grade 10 East → Grade 11 East</p>
    </div>
  )
}
