// Strongest / Weakest / Gap vs Stream / Recommendation

import {
  FaArrowUp,
  FaArrowDown,
  FaTrophy,
  FaExclamationTriangle,
  FaLightbulb,
  FaChartLine,
  FaEquals,
} from 'react-icons/fa'

/**
 * Props:
 * learner: { name, admNo, pathway }
 * items: [
 *   { key, label, learnerScore, streamScore }
 *   // learnerScore / streamScore = Marks (%) 0-100, or Mean AL if mode === 'al'
 * ]
 * mode: 'marks' (default, 0-100) | 'al' (1-8, lower is better)
 * onViewSubject?: (key) => void
 */
export default function GapAnalysisBox({
  learner = { name: 'Learner', admNo: '', pathway: '' },
  items = [],
  mode = 'marks',
  onViewSubject,
}) {
  if (!items || items.length === 0) {
    return (
      <div className="gap-box empty">
        <FaChartLine /> No gap data yet. Load learner + stream averages first.
      </div>
    )
  }

  // Gap: for marks, higher is better. For AL, lower is better (1 = best).
  const withGap = items.map((it) => {
    const learnerScore = Number(it.learnerScore) || 0
    const streamScore = Number(it.streamScore) || 0
    const gap = mode === 'al' ? streamScore - learnerScore : learnerScore - streamScore
    return { ...it, learnerScore, streamScore, gap }
  })

  // Strongest = biggest positive gap. Weakest = biggest negative gap.
  const sortedByGap = [...withGap].sort((a, b) => b.gap - a.gap)
  const strongest = sortedByGap[0]
  const weakest = sortedByGap[sortedByGap.length - 1]

  // Biggest absolute gap = priority focus
  const biggestGap = [...withGap].sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))[0]

  const avgGap = withGap.reduce((sum, it) => sum + it.gap, 0) / withGap.length
  const aboveCount = withGap.filter((it) => it.gap > 0).length
  const belowCount = withGap.filter((it) => it.gap < 0).length
  const equalCount = withGap.length - aboveCount - belowCount

  const formatScore = (v) => (mode === 'al' ? `AL ${v.toFixed(1)}` : `${Math.round(v)}%`)
  const formatGap = (g) => {
    const sign = g > 0 ? '+' : ''
    return mode === 'al' ? `${sign}${g.toFixed(1)} AL` : `${sign}${g.toFixed(1)}%`
  }

  const getGapClass = (g) => (g > 0 ? 'positive' : g < 0 ? 'negative' : 'neutral')
  const getGapIcon = (g) => (g > 0 ? <FaArrowUp /> : g < 0 ? <FaArrowDown /> : <FaEquals />)

  // Recommendation - generated from data, not hard-coded
  const getRecommendation = () => {
    if (!weakest) return ''
    if (weakest.gap >= 0) {
      return (
        `${learner.name} is at or above stream average in every ${mode === 'al' ? 'area' : 'subject'}. ` +
        `Focus on stretching ${strongest.label} further and mentoring peers in ${weakest.label}.`
      )
    }
    if (Math.abs(weakest.gap) >= 15 && mode !== 'al') {
      return (
        `Priority: ${weakest.label}. Gap is ${formatGap(weakest.gap)} vs stream. ` +
        `Recommend targeted revision, extra practice and teacher follow-up in ${weakest.label} before next assessment. ` +
        `Keep building on strength in ${strongest.label}.`
      )
    }
    if (Math.abs(weakest.gap) >= 1.5 && mode === 'al') {
      return (
        `Priority: ${weakest.label}. Gap is ${formatGap(weakest.gap)} vs stream. ` +
        `Recommend targeted support in ${weakest.label}. Keep building on strength in ${strongest.label}.`
      )
    }
    return (
      `Focus next on ${weakest.label} (${formatGap(weakest.gap)} vs stream) while maintaining strength in ${strongest.label}. ` +
      `Small, steady gains in ${weakest.label} will lift the overall Mean.`
    )
  }

  return (
    <div className="gap-box">
      <div className="gap-header">
        <h3>
          <FaChartLine /> Gap Analysis — {learner.name} {learner.admNo ? `(${learner.admNo})` : ''}
        </h3>
        {learner.pathway && <span className="pathway-pill">{learner.pathway}</span>}
      </div>

      <div className="gap-summary">
        <div className="gap-stat">
          <span className="gap-stat-label">Avg Gap vs Stream</span>
          <span className={`gap-stat-value ${getGapClass(avgGap)}`}>
            {getGapIcon(avgGap)} {formatGap(avgGap)}
          </span>
        </div>
        <div className="gap-stat">
          <span className="gap-stat-label">Above Stream</span>
          <span className="gap-stat-value positive">{aboveCount}</span>
        </div>
        <div className="gap-stat">
          <span className="gap-stat-label">Below Stream</span>
          <span className="gap-stat-value negative">{belowCount}</span>
        </div>
        <div className="gap-stat">
          <span className="gap-stat-label">At Stream</span>
          <span className="gap-stat-value neutral">{equalCount}</span>
        </div>
      </div>

      <div className="gap-cards">
        <div className="gap-card strongest">
          <div className="gap-card-icon">
            <FaTrophy />
          </div>
          <div>
            <span className="gap-card-label">Strongest</span>
            <strong>{strongest.label}</strong>
            <span>
              Learner {formatScore(strongest.learnerScore)} • Stream{' '}
              {formatScore(strongest.streamScore)}
            </span>
            <span className={`gap-pill ${getGapClass(strongest.gap)}`}>
              {getGapIcon(strongest.gap)} {formatGap(strongest.gap)} vs Stream
            </span>
          </div>
        </div>

        <div className="gap-card weakest">
          <div className="gap-card-icon">
            <FaExclamationTriangle />
          </div>
          <div>
            <span className="gap-card-label">Weakest — Priority Focus</span>
            <strong>{weakest.label}</strong>
            <span>
              Learner {formatScore(weakest.learnerScore)} • Stream{' '}
              {formatScore(weakest.streamScore)}
            </span>
            <span className={`gap-pill ${getGapClass(weakest.gap)}`}>
              {getGapIcon(weakest.gap)} {formatGap(weakest.gap)} vs Stream
            </span>
          </div>
        </div>

        <div className="gap-card biggest">
          <div className="gap-card-icon">
            <FaChartLine />
          </div>
          <div>
            <span className="gap-card-label">Biggest Gap</span>
            <strong>{biggestGap.label}</strong>
            <span>
              Learner {formatScore(biggestGap.learnerScore)} • Stream{' '}
              {formatScore(biggestGap.streamScore)}
            </span>
            <span className={`gap-pill ${getGapClass(biggestGap.gap)}`}>
              {getGapIcon(biggestGap.gap)} {formatGap(biggestGap.gap)} vs Stream
            </span>
          </div>
        </div>
      </div>

      <div className="gap-table-wrap">
        <table className="gap-table">
          <thead>
            <tr>
              <th>Subject / Competency</th>
              <th>Learner</th>
              <th>Stream Avg</th>
              <th>Gap vs Stream</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {withGap.map((it) => (
              <tr key={it.key}>
                <td className="left">{it.label}</td>
                <td>
                  <strong>{formatScore(it.learnerScore)}</strong>
                </td>
                <td>{formatScore(it.streamScore)}</td>
                <td className={getGapClass(it.gap)}>
                  {getGapIcon(it.gap)} {formatGap(it.gap)}
                </td>
                <td>
                  {onViewSubject && (
                    <button
                      className="btn-text"
                      type="button"
                      onClick={() => onViewSubject(it.key)}
                    >
                      View
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="gap-recommendation">
        <FaLightbulb />
        <div>
          <strong>Recommendation</strong>
          <p>{getRecommendation()}</p>
        </div>
      </div>
    </div>
  )
}
