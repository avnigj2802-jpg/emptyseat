import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

// Put 'iiitm.ac.in' here to allow only institute emails (check the exact domain first).
// Leave it empty to allow any email while you test.
const ALLOWED_DOMAIN = ''

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const backTo = location.state && location.state.from ? location.state.from : '/'

  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage(null)

    const cleanEmail = email.trim().toLowerCase()

    if (ALLOWED_DOMAIN && !cleanEmail.endsWith('@' + ALLOWED_DOMAIN)) {
      setMessage({ type: 'error', text: `Please use your @${ALLOWED_DOMAIN} email.` })
      return
    }
    if (password.length < 6) {
      setMessage({ type: 'error', text: 'Password must be at least 6 characters.' })
      return
    }

    setBusy(true)

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { full_name: name.trim() } },
      })
      setBusy(false)

      if (error) {
        setMessage({ type: 'error', text: error.message })
      } else if (data.session) {
        navigate(backTo, { replace: true })
      } else {
        setMessage({
          type: 'ok',
          text: 'Account created. Check your email for a confirmation link, then log in.',
        })
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      })
      setBusy(false)

      if (error) {
        setMessage({ type: 'error', text: error.message })
      } else {
        navigate(backTo, { replace: true })
      }
    }
  }

  return (
    <div className="app">
      <Link to="/" className="back">← Back to floor plan</Link>

      <div className="auth-card">
        <h1>{mode === 'login' ? 'Log in' : 'Create account'}</h1>
        <p className="subtitle">to reserve a seat</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <>
              <label htmlFor="name">Name</label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </>
          )}

          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {message && <div className={`auth-msg ${message.type}`}>{message.text}</div>}

          <button className="reserve-btn" type="submit" disabled={busy}>
            {busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'login' ? 'New here? ' : 'Already have an account? '}
          <button
            className="link-btn"
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login')
              setMessage(null)
            }}
          >
            {mode === 'login' ? 'Create an account' : 'Log in'}
          </button>
        </p>
      </div>
    </div>
  )
}

export default Login