import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import AreaCard from '../components/AreaCard.jsx'
import GroundPlan from '../components/GroundPlan.jsx'

function formatTime(t) {
  const hour = parseInt(t.split(':')[0], 10)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return `${hour12} ${suffix}`
}

function Home() {
  const [areas, setAreas] = useState([])
  const [rooms, setRooms] = useState([])
  const [floor, setFloor] = useState('ground')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function loadData() {
      await supabase.rpc('release_no_shows')
      const areasResult = await supabase.from('areas').select('*')
      const spacesResult = await supabase
        .from('spaces_live')
        .select('id, area_id, status')
        .order('id')

      if (areasResult.error || spacesResult.error) {
        setError((areasResult.error || spacesResult.error).message)
        setLoading(false)
        return
      }

      const combined = areasResult.data.map((a) => {
        const spacesHere = spacesResult.data.filter((s) => s.area_id === a.id)
        return {
          id: a.id,
          name: a.name,
          floor: a.floor,
          kind: a.kind,
          silent: a.is_silent,
          closes: formatTime(a.closes_at),
          total: spacesHere.length,
          free: spacesHere.filter((s) => s.status === 'free').length,
        }
      })

      setAreas(combined)
      setRooms(spacesResult.data.filter((s) => s.area_id === 'thinking_rooms'))
      setLoading(false)
    }

    loadData()
  }, [])

  if (loading) return <div className="app"><p>Loading...</p></div>
  if (error) return <div className="app"><p>Error: {error}</p></div>

  const stats = {}
  areas.forEach((a) => {
    stats[a.id] = a
  })

  const seatAreas = areas.filter((a) => a.kind === 'seating')
  const freeSeats = seatAreas.reduce((sum, a) => sum + a.free, 0)
  const totalSeats = seatAreas.reduce((sum, a) => sum + a.total, 0)
  const firstAreas = areas.filter((a) => a.floor === 'first')

  return (
    <div className="app wide">
      <header className="home-header">
        <div>
          <h1>emptyseat</h1>
          <p className="subtitle">Library seat availability</p>
        </div>
        <div className="free-badge">
          <strong>{freeSeats}</strong> of {totalSeats} seats free
        </div>
      </header>

      <div className="floor-tabs">
        <button
          className={floor === 'ground' ? 'tab active' : 'tab'}
          onClick={() => setFloor('ground')}
        >
          Ground floor
        </button>
        <button
          className={floor === 'first' ? 'tab active' : 'tab'}
          onClick={() => setFloor('first')}
        >
          First floor
        </button>
      </div>

      <p className="rotate-hint">Tip: rotate your phone for a bigger plan</p>

      {floor === 'ground' ? (
        <div className="plan-wrap">
          <GroundPlan stats={stats} rooms={rooms} />
          <div className="legend">
            <span><span className="dot free"></span>Plenty free</span>
            <span><span className="dot reserved"></span>Filling up</span>
            <span><span className="dot occupied"></span>Almost full</span>
          </div>
        </div>
      ) : (
        <div>
          {firstAreas.map((area) => (
            <AreaCard key={area.id} area={area} />
          ))}
        </div>
      )}
    </div>
  )
}

export default Home