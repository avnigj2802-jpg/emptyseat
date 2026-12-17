import { useNavigate } from 'react-router-dom'

function levelOf(free, total) {
  if (total === 0) return 'none'
  const pct = (free / total) * 100
  if (pct < 20) return 'low'
  if (pct < 50) return 'medium'
  return 'good'
}

const ROOM_SPOTS = [
  { x: 250, y: 74, w: 40, h: 30 },
  { x: 297, y: 74, w: 40, h: 30 },
  { x: 344, y: 74, w: 40, h: 30 },
  { x: 391, y: 74, w: 40, h: 30 },
  { x: 208, y: 124, w: 34, h: 96 },
  { x: 438, y: 124, w: 34, h: 96 },
]

function GroundPlan({ stats, rooms }) {
  const navigate = useNavigate()

  const west = stats.reading_west || { free: 0, total: 0 }
  const east = stats.reading_east || { free: 0, total: 0 }
  const central = stats.central_library || { free: 0, total: 0 }
  const roomsFree = rooms.filter((r) => r.status === 'free').length

  function zoneProps(id, level) {
    return {
      className: `zone ${level}`,
      role: 'button',
      tabIndex: 0,
      onClick: () => navigate(`/area/${id}`),
      onKeyDown: (e) => {
        if (e.key === 'Enter' || e.key === ' ') navigate(`/area/${id}`)
      },
    }
  }

  return (
    <svg className="plan" viewBox="48 44 584 376" role="img" aria-label="Ground floor plan">
      <defs>
        <marker id="arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0L10 5L0 10z" fill="#9aa1ad" />
        </marker>
      </defs>

      <text className="small" x="340" y="64" textAnchor="middle">
        Thinking rooms · {roomsFree} of {rooms.length} free
      </text>

      <g {...zoneProps('reading_west', levelOf(west.free, west.total))}>
        <rect x="64" y="74" width="130" height="270" rx="8" />
        <text className="title" x="129" y="190" textAnchor="middle">Reading room</text>
        <text className="title" x="129" y="210" textAnchor="middle">West</text>
        <text x="129" y="236" textAnchor="middle">{west.free} of {west.total} free</text>
      </g>

      <g {...zoneProps('reading_east', levelOf(east.free, east.total))}>
        <rect x="486" y="74" width="130" height="270" rx="8" />
        <text className="title" x="551" y="190" textAnchor="middle">Reading room</text>
        <text className="title" x="551" y="210" textAnchor="middle">East</text>
        <text x="551" y="236" textAnchor="middle">{east.free} of {east.total} free</text>
      </g>

      <g {...zoneProps('central_library', levelOf(central.free, central.total))}>
        <rect x="250" y="112" width="180" height="120" rx="8" />
        <text className="title" x="340" y="164" textAnchor="middle">Central library</text>
        <text x="340" y="186" textAnchor="middle">{central.free} of {central.total} free</text>
      </g>

      {rooms.slice(0, 6).map((room, i) => {
        const s = ROOM_SPOTS[i]
        return (
          <g key={room.id} {...zoneProps('thinking_rooms', room.status === 'free' ? 'good' : 'low')}>
            <rect x={s.x} y={s.y} width={s.w} height={s.h} rx="4" />
            <text x={s.x + s.w / 2} y={s.y + s.h / 2} textAnchor="middle" dominantBaseline="central">
              {i + 1}
            </text>
          </g>
        )
      })}

      <g className="lobby">
        <rect x="250" y="250" width="180" height="94" rx="8" />
        <text x="340" y="297" textAnchor="middle">Lobby</text>
      </g>

      <line x1="340" y1="386" x2="340" y2="352" stroke="#9aa1ad" strokeWidth="1.5" markerEnd="url(#arrowhead)" />
      <text className="small" x="340" y="406" textAnchor="middle">Entrance</text>
    </svg>
  )
}

export default GroundPlan