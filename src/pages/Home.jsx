import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import LibraryMap from '../components/LibraryMap.jsx'
import BookingSheet from '../components/BookingSheet.jsx'

function toMinutes(t) {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function clockText(t) {
  const [h, m] = t.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return m ? `${h12}:${String(m).padStart(2, '0')} ${suffix}` : `${h12} ${suffix}`
}

function Home() {
  const navigate = useNavigate()
  const [areas, setAreas] = useState([])
  const [spaces, setSpaces] = useState([])
  const [floor, setFloor] = useState('ground')
  const [selected, setSelected] = useState(null)
  const [notice, setNotice] = useState(null)
  const [lightsOn, setLightsOn] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      await supabase.rpc('release_no_shows')
      const areasRes = await supabase.from('areas').select('*')
      const spacesRes = await supabase.from('spaces_live').select('*').order('id')

      if (areasRes.error || spacesRes.error) {
        setError((areasRes.error || spacesRes.error).message)
      } else {
        setAreas(areasRes.data)
        setSpaces(spacesRes.data)
      }
      setLoading(false)
    }
    load()
  }, [reloadKey])

  useEffect(() => {
    const timer = setInterval(() => setReloadKey((k) => k + 1), 30000)
    return () => clearInterval(timer)
  }, [])

  function pickSeat(seat) {
    setSelected(seat)
    setNotice(null)
  }

  if (loading) return <div className="app"><p>Loading...</p></div>
  if (error) return <div className="app"><p>Error: {error}</p></div>

  const areaById = {}
  const stats = {}
  const tablesByArea = {}

  areas.forEach((a) => {
    areaById[a.id] = a
    const here = spaces.filter((s) => s.area_id === a.id)
    stats[a.id] = {
      total: here.length,
      free: here.filter((s) => s.status === 'free').length,
    }

    if (a.kind === 'seating') {
      const byTable = {}
      here.forEach((s) => {
        if (!byTable[s.table_no]) byTable[s.table_no] = []
        byTable[s.table_no].push(s)
      })
      tablesByArea[a.id] = Object.keys(byTable)
        .map(Number)
        .sort((x, y) => x - y)
        .map((no) => ({
          tableNo: no,
          seats: byTable[no].slice().sort((p, q) => p.seat_no - q.seat_no),
        }))
    }
  })

  const thinking = spaces.filter((s) => s.area_id === 'thinking_rooms')
  const charging = spaces.filter((s) => s.area_id === 'charging_spots')

  const seatAreas = areas.filter((a) => a.kind === 'seating')
  const freeSeats = seatAreas.reduce((sum, a) => sum + stats[a.id].free, 0)
  const totalSeats = seatAreas.reduce((sum, a) => sum + stats[a.id].total, 0)

  const selArea = selected ? areaById[selected.area_id] : null

  const nowDate = new Date()
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes()
  const sortedByOpen = areas.slice().sort((a, b) => toMinutes(a.opens_at) - toMinutes(b.opens_at))
  const openMin = areas.length ? toMinutes(sortedByOpen[0].opens_at) : 0
  const closeMin = areas.length ? Math.max(...areas.map((a) => toMinutes(a.closes_at))) : 1440
  const opensText = areas.length ? clockText(sortedByOpen[0].opens_at) : ''
  const forcedDark = new URLSearchParams(window.location.search).get('dark') === '1'
  const closed = forcedDark || nowMin < openMin || nowMin >= closeMin

  return (
    <div className={selected ? 'app wide has-sheet' : 'app wide'}>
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
          onClick={() => { setFloor('ground'); setSelected(null) }}
        >
          Ground floor
        </button>
        <button
          className={floor === 'first' ? 'tab active' : 'tab'}
          onClick={() => { setFloor('first'); setSelected(null) }}
        >
          First floor
        </button>
      </div>

      {notice && <div className="notice">{notice}</div>}

      {closed && (
        <div className="closed-banner">
          <span>
            {forcedDark ? 'Preview: ' : ''}The library is closed. It opens{' '}
            {nowMin >= closeMin ? 'tomorrow ' : ''}at {opensText}. Move your cursor (or drag your
            finger) over the map to look around with your light.
          </span>
          <button className="link-btn" onClick={() => setLightsOn((v) => !v)}>
            {lightsOn ? 'Turn the lights off' : 'Turn on the lights'}
          </button>
        </div>
      )}

      <LibraryMap
        floor={floor}
        tablesByArea={tablesByArea}
        stats={stats}
        thinking={thinking}
        charging={charging}
        selectedId={selected ? selected.id : null}
        onPickSeat={pickSeat}
        onOpenList={(areaId) => navigate(`/area/${areaId}`)}
        onNote={setNotice}
        dark={closed && !lightsOn}
      />

      <div className="legend">
        <span><span className="dot free"></span>Free</span>
        <span><span className="dot reserved"></span>Reserved</span>
        <span><span className="dot occupied"></span>Checked in</span>
        <span><span className="dot mine"></span>Your pick</span>
      </div>

      {selected && selArea && (
        <BookingSheet
          key={selected.id}
          space={selected}
          area={selArea}
          onClose={() => setSelected(null)}
          onBooked={() => {
            setSelected(null)
            setNotice('Seat reserved. Open My booking to see it and scan the QR code when you arrive.')
            setReloadKey((k) => k + 1)
          }}
          onTaken={() => {
            setSelected(null)
            setNotice('Someone just took this seat. Please pick another one.')
            setReloadKey((k) => k + 1)
          }}
        />
      )}
    </div>
  )
}

export default Home