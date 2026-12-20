import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext.jsx'

const DURATIONS = [30, 60, 90, 120, 240]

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

function atToday(t) {
  const [h, m] = t.split(':').map(Number)
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return d
}

function clockLabel(t) {
  const [h, m] = t.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return m ? `${h12}:${pad(m)} ${suffix}` : `${h12} ${suffix}`
}

function BookingSheet({ space, area, onClose, onBooked, onTaken }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isRoom = space.type === 'room'

  const untilClose = Math.floor((atToday(area.closes_at).getTime() - Date.now()) / 60000)
  const isOpen = Date.now() >= atToday(area.opens_at).getTime() && untilClose > 0
  const options = DURATIONS.filter((m) => m <= area.max_booking_minutes && m <= untilClose)

  const [minutes, setMinutes] = useState(60)
  const [group, setGroup] = useState(isRoom ? space.min_group : 1)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  const mins = options.includes(minutes) ? minutes : options[options.length - 1]

  let title = space.label
  let detail = ''
  if (space.type === 'seat') {
    title = `Table ${space.table_no} · Seat ${space.seat_no}`
    detail = space.has_power ? 'Power socket at this table' : 'No power socket'
  } else if (isRoom) {
    detail = `Seats up to ${space.capacity} · minimum group of ${space.min_group}`
  } else {
    detail = `Charging spot · limit ${area.max_booking_minutes} minutes`
  }

  const groupSizes = isRoom
    ? Array.from({ length: space.capacity - space.min_group + 1 }, (_, i) => space.min_group + i)
    : []

  async function reserve() {
    setMessage(null)

    if (!user) {
      navigate('/login', { state: { from: window.location.pathname } })
      return
    }

    const start = new Date()
    const end = new Date(start.getTime() + mins * 60000)

    setBusy(true)
    const { error } = await supabase.from('reservations').insert({
      space_id: space.id,
      user_id: user.id,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      group_size: group,
    })
    setBusy(false)
        if (error && error.message.includes('one_booking_at_a_time_per_user')) {
      sending.current = false
      setBusy(false)
      setMessage('You already have an active booking. Cancel it first.')
      return
    }
    if (error) {
        setMessage(error.code + ': ' + error.message)
      return
    }
    onBooked()
  }

  let buttonText = 'Reserve this seat'
  if (isRoom) buttonText = 'Book this room'
  if (space.type === 'charging') buttonText = 'Book this spot'
  if (busy) buttonText = 'Booking...'
  if (!user) buttonText = 'Log in to book'

  return (
    <div className="sheet">
      <div className="sheet-top">
        <strong>{title}</strong>
        <button className="sheet-close" onClick={onClose}>✕</button>
      </div>
      <p className="sheet-line">{area.name} · {detail}</p>

      {!isOpen && (
        <p className="sheet-line">
          Open {clockLabel(area.opens_at)} to {clockLabel(area.closes_at)}. Please come back
          during opening hours.
        </p>
      )}

      {isOpen && (
        <>
          {isRoom && (
            <p className="sheet-line">
              Group size{' '}
              <select value={group} onChange={(e) => setGroup(Number(e.target.value))}>
                {groupSizes.map((g) => (
                  <option key={g} value={g}>{g} people</option>
                ))}
              </select>
            </p>
          )}
          <p className="sheet-line">
            For{' '}
            <select value={mins} onChange={(e) => setMinutes(Number(e.target.value))}>
              {options.map((m) => (
                <option key={m} value={m}>{durationText(m)}</option>
              ))}
            </select>{' '}
            · until {timeText(new Date(Date.now() + mins * 60000))}
          </p>
          {message && <div className="auth-msg error">{message}</div>}
          <button className="reserve-btn" onClick={reserve} disabled={busy}>
            {buttonText}
          </button>
        </>
      )}
    </div>
  )
}

export default BookingSheet