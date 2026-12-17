import { FaStar, FaCheckCircle, FaExclamationCircle, FaTimesCircle } from 'react-icons/fa'

// CBE Rubric Map: Code -> Label, Points, % Range, Colour class
export const RUBRIC_INFO = {
  EE1: {
    label: 'Exceeding Expectations',
    short: 'EE',
    points: 8,
    range: '90-100%',
    className: 'badge-EE',
  },
  EE2: {
    label: 'Exceeding Expectations',
    short: 'EE',
    points: 7,
    range: '75-89%',
    className: 'badge-EE',
  },
  ME1: {
    label: 'Meeting Expectations',
    short: 'ME',
    points: 6,
    range: '58-74%',
    className: 'badge-ME',
  },
  ME2: {
    label: 'Meeting Expectations',
    short: 'ME',
    points: 5,
    range: '41-57%',
    className: 'badge-ME',
  },
  AE1: {
    label: 'Approaching Expectations',
    short: 'AE',
    points: 4,
    range: '31-40%',
    className: 'badge-AE',
  },
  AE2: {
    label: 'Approaching Expectations',
    short: 'AE',
    points: 3,
    range: '21-30%',
    className: 'badge-AE',
  },
  BE1: {
    label: 'Below Expectations',
    short: 'BE',
    points: 2,
    range: '11-20%',
    className: 'badge-BE',
  },
  BE2: {
    label: 'Below Expectations',
    short: 'BE',
    points: 1,
    range: '0-10%',
    className: 'badge-BE',
  },
  // Non-Examined Areas use only EE / ME / AE / BE (no 1/2 split, no points)
  EE: {
    label: 'Exceeding Expectations',
    short: 'EE',
    points: null,
    range: 'Rubric only',
    className: 'badge-EE',
  },
  ME: {
    label: 'Meeting Expectations',
    short: 'ME',
    points: null,
    range: 'Rubric only',
    className: 'badge-ME',
  },
  AE: {
    label: 'Approaching Expectations',
    short: 'AE',
    points: null,
    range: 'Rubric only',
    className: 'badge-AE',
  },
  BE: {
    label: 'Below Expectations',
    short: 'BE',
    points: null,
    range: 'Rubric only',
    className: 'badge-BE',
  },
}

function getIcon(code) {
  const short = code?.slice(0, 2)
  if (short === 'EE') return <FaStar className="badge-icon" />
  if (short === 'ME') return <FaCheckCircle className="badge-icon" />
  if (short === 'AE') return <FaExclamationCircle className="badge-icon" />
  return <FaTimesCircle className="badge-icon" />
}

export default function RubricBadge({ code, showPoints = false, showRange = false }) {
  const info = RUBRIC_INFO[code] || RUBRIC_INFO['ME1']

  return (
    <span className={`badge ${info.className}`} title={`${info.label} • ${info.range}`}>
      {getIcon(code)}
      {code}
      {showPoints && info.points !== null && <span> • {info.points} pts</span>}
      {showRange && <span> • {info.range}</span>}
    </span>
  )
}

// Helper: get full label for a rubric code
export function getRubricLabel(code) {
  return RUBRIC_INFO[code]?.label || 'Meeting Expectations'
}

// Helper: get points for a rubric code
export function getRubricPoints(code) {
  return RUBRIC_INFO[code]?.points ?? 0
}
