import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import AreaPage from './pages/Areapage'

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