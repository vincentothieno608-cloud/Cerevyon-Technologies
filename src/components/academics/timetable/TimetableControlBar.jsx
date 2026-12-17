import { FaPlay, FaTrash, FaCheckCircle, FaFilePdf, FaCopy, FaLock } from 'react-icons/fa'

export default function TimetableControlBar({
  title,
  school,
  term,
  status = 'Active',
  streamCount = 10,
  onGenerate,
  onClear,
  onValidate,
  onExport,
  onDuplicate,
  onLock,
  isGenerating = false,
}) {
  return (
    <div className="tt-card">
      <div className="tt-row-between">
        <h3>{title || 'Term 1 - 2026 Master Timetable'}</h3>
        <div className="tt-actions">
          <button className="tt-btn" onClick={onGenerate} disabled={isGenerating}>
            <FaPlay /> {isGenerating ? 'Generating...' : 'Generate Timetable'}
          </button>
          <button className="tt-btn-light" onClick={onClear}>
            <FaTrash /> Clear Timetable
          </button>
          <button className="tt-btn-light" onClick={onValidate}>
            <FaCheckCircle /> Validate / Check Clashes
          </button>
          <button className="tt-btn-light" onClick={onExport}>
            <FaFilePdf /> Export PDF
          </button>
          <button className="tt-btn-light" onClick={onDuplicate}>
            <FaCopy /> Duplicate
          </button>
          <button className="tt-btn-light" onClick={onLock}>
            <FaLock /> Lock Selected
          </button>
        </div>
      </div>
      <p className="tt-meta">
        {[school, term, status, `${streamCount} streams`, 'Mon–Fri', 'Lessons 1–8']
          .filter(Boolean)
          .join(' · ')}
      </p>
      <p className="tt-description">
        Create and check a CBE timetable using your school&apos;s class, subject, teacher, and room
        allocations.
      </p>
      <div className="tt-cbe-rules">
        <strong>CBE ONLY • Grades 10–12</strong>
        <span>Kenya 40 Rule · 40 lessons / week · 8 / day · 40 min · 8:20–15:30</span>
        <span>
          Break after every 2 · Only 1 double for STEM / Arts · Core single only · PE before break
        </span>
      </div>
      <p className="tt-info">
        Generate order: Locked → Combined → Doubles → Singles. Clear keeps locked lessons.
      </p>
    </div>
  )
}
