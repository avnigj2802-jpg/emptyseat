import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import AreaCard from './components/AreaCard'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AreaPage from './pages/AreaPage'


const ORDER = [
  'reading_east',
  'reading_west',
  'central_library',
  'thinking_rooms',
  'first_floor',
  'charging_spots',
]

function formatTime(t) {
  const hour = parseInt(t.split(':')[0], 10)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return `${hour12} ${suffix}`
}

function Home() {
  const [areas, setAreas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function loadData() {
      const areasResult = await supabase.from('areas').select('*')
      const spacesResult = await supabase
        .from('spaces_live')
        .select('id, area_id, status')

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

      combined.sort((x, y) => ORDER.indexOf(x.id) - ORDER.indexOf(y.id))
      setAreas(combined)
      setLoading(false)
    }

    loadData()
  }, [])

  if (loading) return <div className="app"><p>Loading...</p></div>
  if (error) return <div className="app"><p>Error: {error}</p></div>

  const seatAreas = areas.filter((a) => a.kind === 'seating')
  const freeSeats = seatAreas.reduce((sum, a) => sum + a.free, 0)
  const totalSeats = seatAreas.reduce((sum, a) => sum + a.total, 0)

  const groundAreas = areas.filter((a) => a.floor === 'ground')
  const firstAreas = areas.filter((a) => a.floor === 'first')

  return (
    <div className="app">
      <header>
        <h1>emptyseat</h1>
        <p className="subtitle">Library seat availability</p>
      </header>

      <section className="summary">
        <div className="big">{freeSeats}</div>
        <p>of {totalSeats} seats free right now</p>
      </section>

      <h2 className="floor-title">Ground Floor</h2>
      {groundAreas.map((area) => (
        <AreaCard key={area.id} area={area} />
      ))}

      <h2 className="floor-title">First Floor</h2>
      {firstAreas.map((area) => (
        <AreaCard key={area.id} area={area} />
      ))}
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/area/:areaId" element={<AreaPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App