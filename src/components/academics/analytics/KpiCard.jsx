// src/components/academics/analytics/KpiCard.jsx
// CEREVYON TECHNOLOGIES - KPI Card
// Icons: react-icons ONLY - no emojis
import { FaArrowUp, FaArrowDown, FaMinus, FaChartBar } from 'react-icons/fa';

export default function KpiCard({
  title,
  value,
  sub,
  icon,
  trend, // 'up' | 'down' | 'flat'
  trendText,
}) {
  const renderTrendIcon = () => {
    if (trend === 'up') return <FaArrowUp className="trend-icon up" />;
    if (trend === 'down') return <FaArrowDown className="trend-icon down" />;
    if (trend === 'flat') return <FaMinus className="trend-icon flat" />;
    return null;
  };

  return (
    <div className="kpi">
      <div className="kpi-top">
        <p className="kpi-title">{title}</p>
        <span className="kpi-icon">{icon || <FaChartBar />}</span>
      </div>

      <h3 className="kpi-value">{value}</h3>
      {sub && <small className="kpi-sub">{sub}</small>}

      {trendText && (
        <div className={`kpi-trend trend-${trend || 'flat'}`}>
          {renderTrendIcon()}
          <span>{trendText}</span>
        </div>
      )}
    </div>
  );
}