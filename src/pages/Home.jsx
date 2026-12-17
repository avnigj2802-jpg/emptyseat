import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext.jsx'
import LibraryMap from '../components/LibraryMap.jsx'

const DURATIONS = [30, 60, 120, 240]

function pad(n) {
  return String(n).padStart(2, '0')
}

function timeText(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function durationText(m) {
  if (m < 60) return `${m} min`
  const h = m / 60
  return `${h} hour${h > 1 ? 's' : ''}`
}

function Home() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [areas, setAreas] = useState([])
  const [spaces, setSpaces] = useState([])
  const [floor, setFloor] = useState('ground')
  const [selected, setSelected] = useState(null)
  const [minutes, setMinutes] = useState(60)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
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

  async function handleReserve() {
    setNotice(null)

    if (!user) {
      navigate('/login', { state: { from: '/' } })
      return
    }

    const start = new Date()
    const end = new Date(start.getTime() + minutes * 60000)

    setBusy(true)
    const { error: insertError } = await supabase.from('reservations').insert({
      space_id: selected.id,
      user_id: user.id,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
    })
    setBusy(false)

    if (insertError) {
      if (insertError.code === '23P01') {
        setNotice('Someone just took this seat. Please pick another one.')
        setSelected(null)
        setReloadKey((k) => k + 1)
      } else {
        setNotice('Could not reserve: ' + insertError.message)
      }
      return
    }

    setSelected(null)
    setNotice('Seat reserved. Open My booking to see it.')
    setReloadKey((k) => k + 1)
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
  const options = selArea ? DURATIONS.filter((m) => m <= selArea.max_booking_minutes) : DURATIONS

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
      />

      <div className="legend">
        <span><span className="dot free"></span>Free</span>
        <span><span className="dot reserved"></span>Reserved</span>
        <span><span className="dot occupied"></span>Checked in</span>
        <span><span className="dot mine"></span>Your pick</span>
      </div>

      {selected && (
        <div className="sheet">
          <div className="sheet-top">
            <strong>Table {selected.table_no} · Seat {selected.seat_no}</strong>
            <button className="sheet-close" onClick={() => setSelected(null)}>✕</button>
          </div>
          <p className="sheet-line">
            {selArea ? selArea.name : ''} · {selected.has_power ? 'Power socket at this table' : 'No power socket'}
          </p>
          <p className="sheet-line">
            For{' '}
            <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {options.map((m) => (
                <option key={m} value={m}>{durationText(m)}</option>
              ))}
            </select>{' '}
            · until {timeText(new Date(Date.now() + minutes * 60000))}
          </p>
          <button className="reserve-btn" onClick={handleReserve}>
            {busy ? 'Reserving...' : user ? 'Reserve this seat' : 'Log in to reserve'}
          </button>
        </div>
      )}
    </div>
  )
}

export default Home