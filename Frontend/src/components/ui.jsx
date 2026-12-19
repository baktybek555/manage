import { useEffect } from 'react'
import { money, monthLabel, shiftMonth } from '../format'

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Закрыть">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function MonthPicker({ value, onChange }) {
  return (
    <div className="month-picker">
      <button className="icon-btn" onClick={() => onChange(shiftMonth(value, -1))} aria-label="Предыдущий месяц">‹</button>
      <span>{monthLabel(value)}</span>
      <button className="icon-btn" onClick={() => onChange(shiftMonth(value, 1))} aria-label="Следующий месяц">›</button>
    </div>
  )
}

export function BudgetBar({ budget }) {
  if (!budget) return null
  const pct = Math.min(budget.percent, 100)
  return (
    <div className="budget-bar">
      <div className="budget-bar-track">
        <div className={`budget-bar-fill ${budget.status}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="budget-bar-legend">
        <span>Потрачено {money(budget.spent)} из {money(budget.amount)}</span>
        <strong className={budget.status}>{budget.percent}%</strong>
      </div>
    </div>
  )
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>
}

export function Loader() {
  return <div className="loader" aria-label="Загрузка" />
}

export function ErrorBox({ error }) {
  if (!error) return null
  return <div className="alert">{error.message || String(error)}</div>
}

export function Field({ label, error, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <small className="field-error">{Array.isArray(error) ? error.join(' ') : error}</small>}
    </label>
  )
}
