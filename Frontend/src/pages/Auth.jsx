import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { Field } from '../components/ui'

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="brand big">
          <img src="/favicon.svg" alt="" width="44" height="44" />
          <span>BudgetMate</span>
        </div>
        <p>Учитывайте доходы и расходы, держите месячный бюджет под контролем и смотрите, куда уходят деньги.</p>
        <ul>
          <li>Операции по категориям</li>
          <li>Месячный бюджет с остатком на день</li>
          <li>Наглядная статистика</li>
        </ul>
      </div>
      <div className="auth-card">
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        {children}
      </div>
    </div>
  )
}

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(form.username.trim(), form.password)
      navigate('/')
    } catch (err) {
      setError(err.status === 401 ? 'Неверный логин или пароль.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Вход" subtitle="Рады видеть снова">
      <form onSubmit={submit} className="form">
        <Field label="Логин">
          <input autoComplete="username" required value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </Field>
        <Field label="Пароль">
          <input type="password" autoComplete="current-password" required value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        {error && <div className="alert">{error}</div>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Входим…' : 'Войти'}</button>
      </form>
      <p className="auth-switch">Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></p>
    </AuthShell>
  )
}

export function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', first_name: '', email: '', password: '', password_confirm: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      await register({ ...form, username: form.username.trim() })
      navigate('/')
    } catch (err) {
      setErrors(err.data && typeof err.data === 'object' ? err.data : { detail: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Регистрация" subtitle="Займёт меньше минуты">
      <form onSubmit={submit} className="form">
        <div className="row">
          <Field label="Логин" error={errors.username}>
            <input autoComplete="username" required value={form.username} onChange={set('username')} />
          </Field>
          <Field label="Имя" error={errors.first_name}>
            <input autoComplete="given-name" value={form.first_name} onChange={set('first_name')} />
          </Field>
        </div>
        <Field label="Email" error={errors.email}>
          <input type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Пароль" error={errors.password}>
          <input type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set('password')} />
        </Field>
        <Field label="Повторите пароль" error={errors.password_confirm}>
          <input type="password" autoComplete="new-password" required value={form.password_confirm} onChange={set('password_confirm')} />
        </Field>
        {(errors.detail || errors.non_field_errors) && <div className="alert">{errors.detail || errors.non_field_errors}</div>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Создаём…' : 'Создать аккаунт'}</button>
      </form>
      <p className="auth-switch">Уже есть аккаунт? <Link to="/login">Войти</Link></p>
    </AuthShell>
  )
}
