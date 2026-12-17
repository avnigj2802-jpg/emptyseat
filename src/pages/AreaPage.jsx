import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext.jsx'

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

function TableBlock({ tableNo, seats, selectedId, onPick }) {
  const half = Math.ceil(seats.length / 2)
  const top = seats.slice(0, half)
  const bottom = seats.slice(half)

  function chair(seat) {
    const cls = seat.id === selectedId ? 'chair selected' : `chair ${seat.status}`
    return (
      <button
        key={seat.id}
        className={cls}
        disabled={seat.status !== 'free'}
        title={seat.label}
        onClick={() => onPick(seat)}
      >
        {seat.seat_no}
      </button>
    )
  }

  return (
    <div className="table-block">
      <div className="chair-row">{top.map(chair)}</div>
      <div className="table-top">Table {tableNo}</div>
      <div className="chair-row">{bottom.map(chair)}</div>
    </div>
  )
}

function AreaPage() {
  const { areaId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [area, setArea] = useState(null)
  const [spaces, setSpaces] = useState([])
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
      const areaRes = await supabase.from('areas').select('*').eq('id', areaId).single()
      const spacesRes = await supabase
        .from('spaces_live')
        .select('*')
        .eq('area_id', areaId)
        .order('id')

      if (areaRes.error || spacesRes.error) {
        setError((areaRes.error || spacesRes.error).message)
      } else {
        setArea(areaRes.data)
        setSpaces(spacesRes.data)
      }
      setLoading(false)
    }
    load()
  }, [areaId, reloadKey])

    async function handleReserve() {
    setNotice(null)

    if (!user) {
      navigate('/login', { state: { from: `/area/${areaId}` } })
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
    setNotice('Seat reserved')
    setReloadKey((k) => k + 1)
  }

  if (loading) return <div className="app"><p>Loading...</p></div>
  if (error) return <div className="app"><p>Error: {error}</p></div>

  const freeCount = spaces.filter((s) => s.status === 'free').length
  const options = DURATIONS.filter((m) => m <= area.max_booking_minutes)

  const tables = {}
  spaces.forEach((s) => {
    if (!tables[s.table_no]) tables[s.table_no] = []
    tables[s.table_no].push(s)
  })
  Object.keys(tables).forEach((t) => {
    tables[t].sort((a, b) => a.seat_no - b.seat_no)
  })

  return (
    <div className={selected ? 'app wide has-sheet' : 'app wide'}>
      <Link to="/" className="back">← Back to floor plan</Link>
      <h1>{area.name}</h1>
      <p className="subtitle">
        {freeCount} of {spaces.length} free · {area.is_silent ? 'Silent zone' : 'Group talk OK'}
      </p>

      <div className="legend">
        <span><span className="dot free"></span>Free</span>
        <span><span className="dot reserved"></span>Reserved</span>
        <span><span className="dot occupied"></span>Taken</span>
        <span><span className="dot mine"></span>Your pick</span>
      </div>

      {notice && <div className="notice">{notice}</div>}

      {area.kind === 'seating' && (
        <div className="tables-grid">
          {Object.keys(tables).map((tableNo) => (
            <TableBlock
              key={tableNo}
              tableNo={tableNo}
              seats={tables[tableNo]}
              selectedId={selected ? selected.id : null}
              onPick={(seat) => {
                setSelected(seat)
                setNotice(null)
              }}
            />
          ))}
        </div>
      )}

      {area.kind !== 'seating' &&
        spaces.map((s) => (
          <div className="card" key={s.id}>
            <div className="card-top">
              <h3>{s.label}</h3>
              <span className={`pill ${s.status}`}>{s.status}</span>
            </div>
            {s.type === 'room' && (
              <p className="hours">
                Seats {s.capacity} · minimum group of {s.min_group}
              </p>
            )}
          </div>
        ))}

      {selected && (
        <div className="sheet">
          <div className="sheet-top">
            <strong>Table {selected.table_no} · Seat {selected.seat_no}</strong>
            <button className="sheet-close" onClick={() => setSelected(null)}>✕</button>
          </div>
          <p className="sheet-line">
            {area.name} · {selected.has_power ? 'Power socket at this table' : 'No power socket'}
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

export default AreaPage