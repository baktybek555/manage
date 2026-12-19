import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth'

const NAV = [
  { to: '/', label: 'Обзор', icon: '◎', end: true },
  { to: '/transactions', label: 'Операции', icon: '⇅' },
  { to: '/budget', label: 'Бюджет', icon: '◔' },
  { to: '/stats', label: 'Статистика', icon: '▤' },
  { to: '/categories', label: 'Категории', icon: '▦' },
  { to: '/profile', label: 'Профиль', icon: '◉' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)

  return (
    <div className="app">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <img src="/favicon.svg" alt="" width="32" height="32" />
          <span>BudgetMate</span>
        </div>
        <nav>
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}>
              <span className="nav-icon" aria-hidden>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="user-chip">
            <span className="avatar">{(user?.first_name || user?.username || '?')[0].toUpperCase()}</span>
            <span className="user-name">{user?.first_name || user?.username}</span>
          </div>
          <button className="btn ghost small" onClick={logout}>Выйти</button>
        </div>
      </aside>
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="icon-btn burger" onClick={() => setOpen(true)} aria-label="Меню">☰</button>
          <span className="topbar-brand">BudgetMate</span>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
