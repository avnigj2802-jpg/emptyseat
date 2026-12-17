import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'

function AccountBar() {
  const { user, ready, signOut } = useAuth()
  const location = useLocation()

  if (!ready || location.pathname === '/login') return null

  return (
    <div className="account-bar">
      {user ? (
        <>
          <Link to="/my-booking" className="link-btn">My booking</Link>
          <span className="account-email">{user.email}</span>
          <button className="link-btn" onClick={signOut}>Log out</button>
        </>
      ) : (
        <Link to="/login" className="link-btn">Log in</Link>
      )}
    </div>
  )
}

export default AccountBar