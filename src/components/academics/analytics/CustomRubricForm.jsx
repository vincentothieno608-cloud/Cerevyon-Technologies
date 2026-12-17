// Custom rubric form and list.
// Admin custom rubrics are separate from the locked Default CBE rubrics:
// they apply below/above the default and never replace it.
import { useState } from 'react'
import { useConfirm } from '../../../context/ConfirmContext'
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaCheckCircle,
  FaTimesCircle,
  FaInfoCircle,
  FaLock,
  FaExclamationTriangle,
} from 'react-icons/fa'

const EMPTY_FORM = {
  id: null,
  code: '',
  label: '',
  min: '',
  max: '',
  points: '',
  comment: '',
  isActive: false,
}

export default function CustomRubricForm({
  customRubrics = [],
  onSave,
  onDelete,
  onSetActive,
  activeRubricSet = 'default',
}) {
  const { confirm } = useConfirm()
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const handleChange = (key, val) => {
    setForm({ ...form, [key]: val })
    setError('')
    setMessage('')
  }

  const validate = () => {
    if (!form.code.trim()) return 'Code is required (e.g. EE+, ME-).'
    if (!form.label.trim()) return 'Label is required (e.g. Exceeding Expectations Plus).'
    if (form.min === '' || form.max === '') return 'Min % and Max % are required.'
    const min = Number(form.min)
    const max = Number(form.max)
    if (Number.isNaN(min) || Number.isNaN(max)) return 'Min / Max must be numbers.'
    if (min < 0 || max > 100) return 'Marks must be between 0 and 100.'
    if (min >= max) return 'Min % must be less than Max %.'
    if (form.points === '' || Number(form.points) < 1) return 'Points must be 1 or more.'

    // Code must be unique among custom rubrics (except the one being edited)
    const duplicate = customRubrics.find(
      (r) => r.code.toLowerCase() === form.code.trim().toLowerCase() && r.id !== editingId,
    )
    if (duplicate) return `Code "${form.code}" already exists in custom rubrics.`

    // Range must not overlap another custom rubric range
    const overlap = customRubrics.find((r) => {
      if (r.id === editingId) return false
      return min <= Number(r.max) && max >= Number(r.min)
    })
    if (overlap)
      return `Range ${min}-${max}% overlaps "${overlap.code}" (${overlap.min}-${overlap.max}%).`

    return null
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const err = validate()
    if (err) {
      setError(err)
      return
    }

    const rubric = {
      id: editingId || `custom-${Date.now()}`,
      code: form.code.trim().toUpperCase(),
      label: form.label.trim(),
      min: Number(form.min),
      max: Number(form.max),
      points: Number(form.points),
      comment: form.comment.trim(),
      isActive: form.isActive,
      isCustom: true,
    }

    if (onSave) onSave(rubric)
    setMessage(editingId ? 'Custom rubric updated.' : 'Custom rubric added.')
    setForm(EMPTY_FORM)
    setEditingId(null)
  }

  const handleEdit = (rubric) => {
    setForm({
      id: rubric.id,
      code: rubric.code,
      label: rubric.label,
      min: rubric.min,
      max: rubric.max,
      points: rubric.points,
      comment: rubric.comment || '',
      isActive: !!rubric.isActive,
    })
    setEditingId(rubric.id)
    setError('')
    setMessage('')
  }

  const handleCancel = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setError('')
  }

  return (
    <div className="custom-rubric-block">
      <div className="custom-rubric-header">
        <div>
          <h3>Admin Custom Rubrics</h3>
          <p>
            <FaInfoCircle /> Custom rubrics apply <strong>below / above</strong> the locked Default
            CBE rubrics. They never replace the default. Default CBE is always available to fall
            back to.
          </p>
        </div>
        <span className={`status-pill ${activeRubricSet === 'custom' ? 'active' : ''}`}>
          {activeRubricSet === 'custom' ? (
            <>
              <FaCheckCircle /> Active — Custom
            </>
          ) : (
            'Custom — Not Active (Default CBE in use)'
          )}
        </span>
      </div>

      <div className="custom-rubric-note">
        <FaLock /> Default CBE (EE1-BE2) is locked and shown in File 11. This form is for{' '}
        <strong>school-specific</strong> additions only.
      </div>

      {/* FORM */}
      <form className="custom-rubric-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>
            Code *
            <input
              value={form.code}
              onChange={(e) => handleChange('code', e.target.value)}
              placeholder="e.g. EE+"
            />
          </label>
          <label>
            Label *
            <input
              value={form.label}
              onChange={(e) => handleChange('label', e.target.value)}
              placeholder="e.g. Exceeding Expectations Plus"
            />
          </label>
          <label>
            Min % *
            <input
              type="number"
              min="0"
              max="100"
              value={form.min}
              onChange={(e) => handleChange('min', e.target.value)}
              placeholder="0"
            />
          </label>
          <label>
            Max % *
            <input
              type="number"
              min="0"
              max="100"
              value={form.max}
              onChange={(e) => handleChange('max', e.target.value)}
              placeholder="100"
            />
          </label>
          <label>
            Points *
            <input
              type="number"
              min="1"
              value={form.points}
              onChange={(e) => handleChange('points', e.target.value)}
              placeholder="e.g. 8"
            />
          </label>
          <label>
            Comment
            <input
              value={form.comment}
              onChange={(e) => handleChange('comment', e.target.value)}
              placeholder="Descriptor for report card"
            />
          </label>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => handleChange('isActive', e.target.checked)}
          />
          Make this rubric active
        </label>

        {error && (
          <div className="alert alert-error">
            <FaExclamationTriangle /> {error}
          </div>
        )}
        {message && (
          <div className="alert alert-success">
            <FaCheckCircle /> {message}
          </div>
        )}

        <div className="form-actions">
          {editingId && (
            <button className="btn-outline" type="button" onClick={handleCancel}>
              <FaTimesCircle /> Cancel Edit
            </button>
          )}
          <button className="btn-primary" type="submit">
            <FaPlus /> {editingId ? 'Update Custom Rubric' : 'Add Custom Rubric'}
          </button>
        </div>
      </form>

      {/* LIST */}
      <h4 className="sub-title">Custom Rubrics List ({customRubrics.length})</h4>
      {customRubrics.length === 0 ? (
        <p className="empty-text">
          No custom rubrics yet. Default CBE rubrics are in use. Add one above if your school needs
          a school-specific level.
        </p>
      ) : (
        <div className="table-wrap">
          <table className="rubric-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Label</th>
                <th>Marks (%)</th>
                <th>Points</th>
                <th>Comment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {[...customRubrics]
                .sort((a, b) => Number(b.max) - Number(a.max))
                .map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span className="rubric-badge rubric-custom">{r.code}</span>
                    </td>
                    <td className="left">{r.label}</td>
                    <td>
                      {r.min} — {r.max}%
                    </td>
                    <td>
                      <strong>{r.points}</strong>
                    </td>
                    <td className="left">{r.comment || '-'}</td>
                    <td>
                      {r.isActive ? (
                        <span className="status-pill active">
                          <FaCheckCircle /> Active
                        </span>
                      ) : (
                        <span className="status-pill">Inactive</span>
                      )}
                    </td>
                    <td className="actions">
                      <button
                        className="icon-btn edit"
                        type="button"
                        title="Edit"
                        onClick={() => handleEdit(r)}
                      >
                        <FaEdit />
                      </button>
                      <button
                        className="icon-btn"
                        type="button"
                        title="Set Active"
                        onClick={() => onSetActive && onSetActive(r.id)}
                        disabled={r.isActive}
                      >
                        <FaCheckCircle />
                      </button>
                      <button
                        className="icon-btn delete"
                        type="button"
                        title="Delete"
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Delete custom rubric?',
                            message: `Delete custom rubric "${r.code}"? Default CBE is not affected.`,
                            confirmLabel: 'Delete',
                            danger: true,
                          })
                          if (ok && onDelete) onDelete(r.id)
                        }}
                      >
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="table-note">
        Deleting a custom rubric never deletes the Default CBE rubrics. To go back to pure CBE, set
        Active Set to Default in File 19 RubricSettingsPage.
      </p>
    </div>
  )
}
