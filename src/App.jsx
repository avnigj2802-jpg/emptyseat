import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './AuthContext.jsx'
import AccountBar from './components/AccountBar.jsx'
import Home from './pages/Home.jsx'
import AreaPage from './pages/AreaPage.jsx'
import Login from './pages/Login.jsx'
import MyBooking from './pages/MyBooking.jsx'
import CheckIn from './pages/CheckIn.jsx'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AccountBar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/area/:areaId" element={<AreaPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/my-booking" element={<MyBooking />} />
          <Route path="/checkin/:token" element={<CheckIn />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App