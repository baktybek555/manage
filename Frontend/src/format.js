const moneyFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2, minimumFractionDigits: 0 })

export const CURRENCY = 'сом'

export function money(value, { sign = false } = {}) {
  const n = Number(value) || 0
  const s = moneyFmt.format(Math.abs(n))
  const prefix = n < 0 ? '−' : sign && n > 0 ? '+' : ''
  return `${prefix}${s} ${CURRENCY}`
}

export function compact(value) {
  const n = Number(value) || 0
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(1).replace('.0', '')}м`
  if (Math.abs(n) >= 1e3) return `${Math.round(n / 1e3)}к`
  return String(Math.round(n))
}

export function currentMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function monthLabel(month, short = false) {
  const [y, m] = month.split('-').map(Number)
  const s = new Date(y, m - 1, 1).toLocaleDateString('ru-RU', {
    month: short ? 'short' : 'long',
    year: short ? undefined : 'numeric',
  })
  return s.charAt(0).toUpperCase() + s.slice(1).replace(' г.', '')
}

export function dateLabel(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', '')
}

export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
