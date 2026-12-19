import { useState } from 'react'
import { api } from '../api'
import { Empty, ErrorBox, Field, Loader, Modal } from '../components/ui'
import { useApi } from '../hooks'

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b']
const ICONS = ['🛒', '🚌', '🏠', '☕', '🎮', '💊', '👕', '📚', '📦', '💼', '🧰', '🎁', '✈️', '🐾', '💡', '📱', '🎬', '⚽', '💰', '➕']

function CategoryForm({ initial, type, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    type: initial?.type || type,
    color: initial?.color || COLORS[7],
    icon: initial?.icon || ICONS[0],
  })
  const [errors, setErrors] = useState({})

  async function submit(e) {
    e.preventDefault()
    try {
      const saved = initial
        ? await api(`/categories/${initial.id}/`, { method: 'PUT', body: form })
        : await api('/categories/', { method: 'POST', body: form })
      onSaved(saved)
    } catch (err) {
      setErrors(err.data && typeof err.data === 'object' ? err.data : { detail: err.message })
    }
  }

  return (
    <Modal title={initial ? 'Изменить категорию' : 'Новая категория'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="segmented">
          <button type="button" className={form.type === 'expense' ? 'active expense' : ''} onClick={() => setForm({ ...form, type: 'expense' })}>Расход</button>
          <button type="button" className={form.type === 'income' ? 'active income' : ''} onClick={() => setForm({ ...form, type: 'income' })}>Доход</button>
        </div>
        {errors.type && <small className="field-error">{errors.type}</small>}
        <Field label="Название" error={errors.name}>
          <input required maxLength={50} autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Цвет" error={errors.color}>
          <div className="swatches">
            {COLORS.map((c) => (
              <button type="button" key={c} className={`swatch ${form.color === c ? 'selected' : ''}`}
                style={{ background: c }} onClick={() => setForm({ ...form, color: c })} aria-label={c} />
            ))}
          </div>
        </Field>
        <Field label="Значок">
          <div className="swatches">
            {ICONS.map((i) => (
              <button type="button" key={i} className={`icon-pick ${form.icon === i ? 'selected' : ''}`}
                onClick={() => setForm({ ...form, icon: i })}>{i}</button>
            ))}
          </div>
        </Field>
        {errors.detail && <div className="alert">{errors.detail}</div>}
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Отмена</button>
          <button className="btn primary">Сохранить</button>
        </div>
      </form>
    </Modal>
  )
}

export default function Categories() {
  const { data, error, reload } = useApi('/categories/')
  const [editing, setEditing] = useState(null)

  async function remove(c) {
    if (!window.confirm(`Удалить категорию «${c.name}»?`)) return
    try {
      await api(`/categories/${c.id}/`, { method: 'DELETE' })
      reload()
    } catch (err) {
      window.alert(err.message)
    }
  }

  const section = (type, title) => {
    const items = (data || []).filter((c) => c.type === type)
    return (
      <div className="card">
        <div className="card-head">
          <h3>{title}</h3>
          <button className="btn ghost small" onClick={() => setEditing({ type })}>+ Категория</button>
        </div>
        {items.length ? (
          <div className="cat-grid">
            {items.map((c) => (
              <div className="cat-item" key={c.id} style={{ '--chip': c.color }}>
                <span className="tx-icon" aria-hidden>{c.icon || '•'}</span>
                <div className="tx-body">
                  <div className="tx-cat">{c.name}</div>
                  <div className="tx-desc">{c.transactions_count} операций</div>
                </div>
                <button className="icon-btn" onClick={() => setEditing(c)} aria-label="Изменить">✎</button>
                <button className="icon-btn danger" onClick={() => remove(c)} aria-label="Удалить"
                  disabled={c.transactions_count > 0} title={c.transactions_count ? 'Есть операции' : 'Удалить'}>🗑</button>
              </div>
            ))}
          </div>
        ) : <Empty>Нет категорий.</Empty>}
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Категории</h1>
          <p className="muted">Группируйте операции так, как удобно вам</p>
        </div>
      </div>
      <ErrorBox error={error} />
      {!data ? <Loader /> : (
        <>
          {section('expense', 'Расходы')}
          {section('income', 'Доходы')}
        </>
      )}
      {editing && (
        <CategoryForm initial={editing.id ? editing : null} type={editing.type}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />
      )}
    </div>
  )
}
