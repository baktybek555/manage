import { useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { Field } from '../components/ui'

export default function Profile() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({ first_name: user.first_name, last_name: user.last_name, email: user.email })
  const [pw, setPw] = useState({ old_password: '', new_password: '' })
  const [msg, setMsg] = useState(null)
  const [pwMsg, setPwMsg] = useState(null)
  const [errors, setErrors] = useState({})

  async function saveProfile(e) {
    e.preventDefault()
    setErrors({})
    try {
      setUser(await api('/auth/me/', { method: 'PATCH', body: form }))
      setMsg({ ok: true, text: 'Профиль сохранён.' })
    } catch (err) {
      setErrors(err.data || {})
      setMsg({ ok: false, text: err.message })
    }
  }

  async function changePassword(e) {
    e.preventDefault()
    try {
      await api('/auth/change-password/', { method: 'POST', body: pw })
      setPw({ old_password: '', new_password: '' })
      setPwMsg({ ok: true, text: 'Пароль изменён.' })
    } catch (err) {
      setPwMsg({ ok: false, text: err.message })
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Профиль</h1>
          <p className="muted">Логин: {user.username} · с нами с {new Date(user.date_joined).toLocaleDateString('ru-RU')}</p>
        </div>
      </div>
      <div className="grid-2">
        <form className="card form" onSubmit={saveProfile}>
          <h3>Личные данные</h3>
          <div className="row">
            <Field label="Имя" error={errors.first_name}>
              <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
            </Field>
            <Field label="Фамилия" error={errors.last_name}>
              <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
            </Field>
          </div>
          <Field label="Email" error={errors.email}>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          {msg && <div className={`alert ${msg.ok ? 'ok' : ''}`}>{msg.text}</div>}
          <div className="form-actions start"><button className="btn primary">Сохранить</button></div>
        </form>

        <form className="card form" onSubmit={changePassword}>
          <h3>Смена пароля</h3>
          <Field label="Текущий пароль">
            <input type="password" autoComplete="current-password" required value={pw.old_password}
              onChange={(e) => setPw({ ...pw, old_password: e.target.value })} />
          </Field>
          <Field label="Новый пароль">
            <input type="password" autoComplete="new-password" required minLength={8} value={pw.new_password}
              onChange={(e) => setPw({ ...pw, new_password: e.target.value })} />
          </Field>
          {pwMsg && <div className={`alert ${pwMsg.ok ? 'ok' : ''}`}>{pwMsg.text}</div>}
          <div className="form-actions start"><button className="btn primary">Изменить пароль</button></div>
        </form>
      </div>
    </div>
  )
}
