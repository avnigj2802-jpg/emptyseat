import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './AuthContext.jsx'
import AccountBar from './components/AccountBar.jsx'
import Home from './pages/Home.jsx'
import AreaPage from './pages/AreaPage.jsx'
import Login from './pages/Login.jsx'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AccountBar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/area/:areaId" element={<AreaPage />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App