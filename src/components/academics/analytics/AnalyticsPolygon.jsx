// src/components/academics/analytics/AnalyticsPolygon.jsx
// CEREVYON TECHNOLOGIES - Analytics Polygon (Radar)
// Icons: react-icons ONLY - no emojis
import { useState } from 'react';
import { FaChartBar, FaUser, FaUsers, FaLightbulb } from 'react-icons/fa';
// src/pages/academics/analytics/AnalyticsPage.jsx
// src/pages/academics/analytics/RankingsPage.jsx
// src/pages/academics/analytics/ResultEntryPage.jsx
import '../../../styles/analytics.css';

export default function AnalyticsPolygon({
  learner,
  compact = false,
  streamAvg,
  mode: requestedMode,
}) {
  // Fallback if no learner passed (for Dashboard preview)
  const data = learner || {
    name: 'Amina Wanjiru',
    admNo: 'ECS/2026/001',
    competencies: [
      { name: 'Communication', al: 7 },
      { name: 'Critical Thinking', al: 8 },
      { name: 'Creativity', al: 6 },
      { name: 'Citizenship', al: 7 },
      { name: 'Digital Literacy', al: 8 },
      { name: 'Self-Efficacy', al: 6 },
      { name: 'Learning to Learn', al: 7 },
    ],
    subjects: [
      { name: 'English', points: 6 },
      { name: 'Kiswahili', points: 7 },
      { name: 'Mathematics', points: 8 },
      { name: 'CSL', points: 6 },
      { name: 'Biology', points: 7 },
      { name: 'Chemistry', points: 6 },
      { name: 'Physics', points: 7 },
    ],
  };

  const [internalMode, setInternalMode] = useState(() =>
    data.competencies?.length ? 'competencies' : 'subjects'
  );
  const mode = requestedMode || internalMode;
  const subjectKeys = ['english', 'kiswahili', 'mathematics', 'csl', 'e1', 'e2', 'e3'];
  const subjectLabels = ['English', 'Kiswahili / KSL', 'Mathematics', 'CSL', 'Elective 1', 'Elective 2', 'Elective 3'];
  const sourceMetrics = mode === 'competencies'
    ? (Array.isArray(data.competencies) ? data.competencies : [])
    : (Array.isArray(data.subjects) ? data.subjects : []);
  const scoreKeys = mode === 'subjects' && sourceMetrics.length === 0 && data.scores
    ? subjectKeys
    : [];
  const labels = sourceMetrics.length
    ? sourceMetrics.map((item, index) => item.name || subjectLabels[index] || `Area ${index + 1}`)
    : scoreKeys.map((key, index) => subjectLabels[index] || key);
  const learnerVals = sourceMetrics.length
    ? sourceMetrics.map((item) => Number(
      mode === 'competencies'
        ? item.al ?? item.points ?? item.score
        : item.points ?? item.al ?? item.score ?? item.pct
    ) || 0)
    : scoreKeys.map((key) => Number(data.scores[key]) || 0);
  const scaleMax = learnerVals.some((value) => value > 8) ? 100 : 8;
  const fallbackStreamVals = scaleMax === 8
    ? [6, 6, 5, 6, 6, 5, 6]
    : learnerVals.map(() => 0);
  const metricKeys = sourceMetrics.length
    ? sourceMetrics.map((item, index) => item.key || subjectKeys[index])
    : scoreKeys;
  const streamVals = Array.isArray(streamAvg)
    ? streamAvg.map((value) => Number(value) || 0)
    : streamAvg && typeof streamAvg === 'object'
      ? metricKeys.map((key) => Number(streamAvg[key]) || 0)
      : fallbackStreamVals;

  const cx = 140;
  const cy = 140;
  const R = 100;

  const point = (v, i, n) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    const r = (v / scaleMax) * R;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  };

  const poly = (vals) =>
    vals.map((v, i) => point(v, i, vals.length).join(',')).join(' ');

  const ring = (v) =>
    Array.from({ length: labels.length }, (_, i) => point(v, i, labels.length).join(',')).join(' ');

  if (labels.length === 0) {
    return (
      <div className="polygon-card">
        <div className="polygon-header">
          <h3><FaChartBar /> Analytics Polygon</h3>
          <span className="polygon-learner">{data.name} • {data.admNo}</span>
        </div>
        <p className="card-note">No {mode} data available for this learner.</p>
      </div>
    );
  }

  // Gap Analysis
  const maxVal = Math.max(...learnerVals);
  const minVal = Math.min(...learnerVals);
  const strongest = labels[learnerVals.indexOf(maxVal)];
  const weakest = labels[learnerVals.indexOf(minVal)];
  const comparableStreamVals = learnerVals.map((_, index) => streamVals[index] || 0);
  const gapIndex = learnerVals
    .map((v, i) => v - comparableStreamVals[i])
    .indexOf(Math.max(...learnerVals.map((v, i) => v - comparableStreamVals[i])));
  const biggestGapLabel = labels[gapIndex];
  const biggestGapValue = learnerVals[gapIndex] - comparableStreamVals[gapIndex];

  return (
    <div className="polygon-card">
      <div className="polygon-header">
        <h3>
          <FaChartBar /> Analytics Polygon
        </h3>
        <span className="polygon-learner">
          {data.name} • {data.admNo}
        </span>
      </div>

      {requestedMode === undefined && (
        <div className="polygon-tabs">
          <button
            className={mode === 'competencies' ? 'active' : ''}
            onClick={() => setInternalMode('competencies')}
          >
            Competencies
          </button>
          <button
            className={mode === 'subjects' ? 'active' : ''}
            onClick={() => setInternalMode('subjects')}
          >
            Subjects
          </button>
        </div>
      )}

      <div className="polygon-body">
        <svg viewBox="0 0 280 280"
          width={compact ? 220 : 280}
          height={compact ? 220 : 280}
          className="polygon-svg"
        >
          {/* Scale rings */}
          {[0.125, 0.375, 0.625, 1].map((fraction) => (
            <polygon
              key={fraction}
              points={ring(scaleMax * fraction)}
              fill="none"
              stroke="#DCFCE7"
              strokeWidth="1"
            />
          ))}

          {/* Axis lines */}
          {labels.map((_, i) => {
            const [x, y] = point(scaleMax, i, labels.length);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
            );
          })}

          {/* Stream Average - grey dashed */}
          <polygon
            points={poly(comparableStreamVals)}
            fill="none"
            stroke="#94A3B8"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />

          {/* Learner - green filled */}
          <polygon
            points={poly(learnerVals)}
            fill="rgba(22,163,74,0.35)"
            stroke="#15803D"
            strokeWidth="2"
          />

          {/* Dots - Learner */}
          {learnerVals.map((v, i) => {
            const [x, y] = point(v, i, labels.length);
            return (
              <circle key={`l-${i}`} cx={x} cy={y} r="4" fill="#15803D">
                <title>{`${labels[i]}: ${scaleMax === 8 ? 'AL' : '%'} ${v}`}</title>
              </circle>
            );
          })}

          {/* Labels */}
          {labels.map((label, i) => {
            const [x, y] = point(scaleMax * 1.1, i, labels.length);
            return (
              <text
                key={label}
                x={x}
                y={y}
                fontSize="8"
                textAnchor="middle"
                fill="#14532D"
                fontWeight="600"
              >
                {label.split(' ')[0]}
              </text>
            );
          })}
        </svg>

        <div className="polygon-side">
          <div className="legend">
            <span>
              <FaUser className="dot-icon green" /> Learner
            </span>
            <span>
              <FaUsers className="dot-icon grey" /> Stream Avg
            </span>
          </div>

          <div className="gap-box">
            <p className="gap-title">
              <FaLightbulb /> Gap Analysis
            </p>
            <p>
              <b>Strongest:</b> {strongest} ({maxVal}{scaleMax === 8 ? ' AL' : '%'})
            </p>
            <p>
              <b>Weakest:</b> {weakest} ({minVal}{scaleMax === 8 ? ' AL' : '%'})
            </p>
            <p>
              <b>Biggest Gap vs Stream:</b> +{biggestGapValue} {biggestGapLabel}
            </p>
            <p>
              <b>Recommendation:</b> Focus on {weakest} projects to lift to EE.
            </p>
          </div>

          <div className="polygon-values">
            {labels.map((label, i) => (
              <div key={label} className="polygon-row">
                <span>{label}</span>
                <span>
                  Learner <b>{learnerVals[i]}</b> • Stream {comparableStreamVals[i]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}