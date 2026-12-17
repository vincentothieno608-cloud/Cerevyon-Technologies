// components/MiniAppCard.jsx — Small card for a mini-app inside a pillar
import { useNavigate } from 'react-router-dom'
import { FiArrowRight } from 'react-icons/fi'
import {
  FaBookOpen,
  FaChartLine,
  FaCalendarCheck,
  FaCheckCircle,
  FaUsers,
  FaComments,
  FaBus,
  FaBuilding,
  FaWallet,
} from 'react-icons/fa'

const ICONS = {
  book: <FaBookOpen />,
  chart: <FaChartLine />,
  calendar: <FaCalendarCheck />,
  check: <FaCheckCircle />,
  users: <FaUsers />,
  chat: <FaComments />,
  bus: <FaBus />,
  building: <FaBuilding />,
  wallet: <FaWallet />,
}

export default function MiniAppCard({ app, color }) {
  const navigate = useNavigate()
  return (
    <article className="mini-card" onClick={() => navigate(app.path)}>
      <span className="mini-icon" style={{ background: color + '22', color }}>
        {ICONS[app.icon] || <FaBookOpen />}
      </span>
      <h3>{app.title}</h3>
      <p>{app.desc}</p>
      <button className="mini-open">
        Open <FiArrowRight />
      </button>
    </article>
  )
}
