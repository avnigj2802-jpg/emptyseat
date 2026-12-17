import { Link } from 'react-router-dom'

function AreaCard({ area }) {
  const percentFree = area.total === 0 ? 0 : Math.round((area.free / area.total) * 100)

  let level = 'good'
  if (percentFree < 50) level = 'medium'
  if (percentFree < 20) level = 'low'

  let unit = 'seats'
  if (area.kind === 'room') unit = 'rooms'
  if (area.kind === 'charging') unit = 'spots'

  return (
    <Link to={`/area/${area.id}`} className="card">
      <div className="card-top">
        <h3>{area.name}</h3>
        <span className="tag">{area.silent ? 'Silent' : 'Group talk OK'}</span>
      </div>
      <p className="count">
        <strong>{area.free}</strong> of {area.total} {unit} free
      </p>
      <div className="bar">
        <div className={`bar-fill ${level}`} style={{ width: `${percentFree}%` }}></div>
      </div>
      <p className="hours">Open until {area.closes}</p>
    </Link>
  )
}

export default AreaCard