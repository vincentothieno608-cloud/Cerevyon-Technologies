// components/PillarCard.jsx — Big 3-pillar card on Dashboard
import { useNavigate } from 'react-router-dom'
import { FiArrowRight, FiLock } from 'react-icons/fi'
import { FaBookOpen, FaBuilding, FaWallet } from 'react-icons/fa'

const ICONS = { book: <FaBookOpen />, building: <FaBuilding />, wallet: <FaWallet /> }

export default function PillarCard({ pillar }) {
  const navigate = useNavigate()
  const isComingSoon = pillar.status === 'Coming Soon'
  return (
    <article
      className={`pillar-card ${isComingSoon ? 'coming-soon' : ''}`}
      onClick={() => navigate(pillar.path)}
    >
      <div className="pillar-top">
        <span
          className="pillar-icon"
          style={{ background: pillar.color + '22', color: pillar.color }}
        >
          {ICONS[pillar.icon]}
        </span>
        <span className={`pillar-status ${isComingSoon ? 'soon' : 'live'}`}>
          {isComingSoon ? <FiLock /> : null} {pillar.status}
        </span>
      </div>
      <span className="pillar-number">{pillar.number}</span>
      <h3>{pillar.title}</h3>
      <p className="pillar-purpose">{pillar.purpose}</p>
      <p className="pillar-desc">{pillar.desc}</p>
      <p className="pillar-count">{pillar.miniApps.length} mini-apps</p>
      <button className="pillar-open">
        {isComingSoon ? 'Coming Soon' : 'Open'} <FiArrowRight />
      </button>
    </article>
  )
}
