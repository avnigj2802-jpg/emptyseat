import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext.jsx'

const MESSAGES = {
  ok: { type: 'ok', text: "You're checked in. Enjoy your study session!" },
  already_checked_in: { type: 'ok', text: 'You are already checked in.' },
  wrong_seat: { type: 'error', text: "This isn't the seat you booked. Open My booking to see your seat." },
  no_booking: { type: 'error', text: 'You have no active booking. Reserve a seat first.' },
  too_late: { type: 'error', text: 'The 15 minute check-in time is over, so your seat was released.' },
  invalid_code: { type: 'error', text: 'This QR code is not valid.' },
  not_logged_in: { type: 'error', text: 'Please log in first.' },
}

function CheckIn() {
  const { token } = useParams()
  const { user, ready } = useAuth()
  const navigate = useNavigate()
  const userId = user ? user.id : null
  const [result, setResult] = useState(null)
  const started = useRef(false)

  useEffect(() => {
    if (!ready) return

    if (!userId) {
      navigate('/login', { state: { from: `/checkin/${token}` }, replace: true })
      return
    }

    if (started.current) return
    started.current = true

    async function run() {
      const { data, error } = await supabase.rpc('check_in_with_token', { p_token: token })
      if (error) {
        setResult({ type: 'error', text: 'This QR code is not valid.' })
      } else {
        setResult(MESSAGES[data] || { type: 'error', text: 'Something went wrong. Please try again.' })
      }
    }
    run()
  }, [ready, userId, token, navigate])

  return (
    <div className="app">
      <h1>Check-in</h1>

      {!result && <p>Checking you in...</p>}

      {result && (
        <div className={`auth-msg ${result.type}`}>{result.text}</div>
      )}

      {result && (
        <div className="btn-row">
          <Link to="/my-booking" className="reserve-btn link-as-btn">My booking</Link>
          <Link to="/" className="btn-secondary link-as-btn">Floor plan</Link>
        </div>
      )}
    </div>
  )
}

export default CheckIn