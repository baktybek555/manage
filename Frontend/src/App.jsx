import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth'
import Layout from './components/Layout'
import { Loader } from './components/ui'
import { Login, Register } from './pages/Auth'
import Budget from './pages/Budget'
import Categories from './pages/Categories'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'
import Stats from './pages/Stats'
import Transactions from './pages/Transactions'

function Private({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="center"><Loader /></div>
  return user ? children : <Navigate to="/login" replace />
}

function Guest({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="center"><Loader /></div>
  return user ? <Navigate to="/" replace /> : children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Guest><Login /></Guest>} />
          <Route path="/register" element={<Guest><Register /></Guest>} />
          <Route element={<Private><Layout /></Private>}>
            <Route index element={<Dashboard />} />
            <Route path="transactions" element={<Transactions />} />
            <Route path="budget" element={<Budget />} />
            <Route path="stats" element={<Stats />} />
            <Route path="categories" element={<Categories />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
