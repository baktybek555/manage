import { useMemo, useState } from 'react'
import { api } from '../api'
import { today } from '../format'
import { useApi } from '../hooks'
import { Field, Modal } from './ui'

/** Модалка добавления/редактирования операции. */
export default function TransactionForm({ initial, defaultType = 'expense', onClose, onSaved }) {
  const { data: categories } = useApi('/categories/')
  const [form, setForm] = useState(() => ({
    type: initial?.type || defaultType,
    amount: initial?.amount || '',
    date: initial?.date || today(),
    category: initial?.category || '',
    description: initial?.description || '',
  }))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const options = useMemo(
    () => (categories || []).filter((c) => c.type === form.type),
    [categories, form.type],
  )
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const switchType = (type) => setForm((f) => ({ ...f, type, category: '' }))

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      const body = { ...form, category: Number(form.category) || null }
      const saved = initial
        ? await api(`/transactions/${initial.id}/`, { method: 'PUT', body })
        : await api('/transactions/', { method: 'POST', body })
      onSaved(saved)
    } catch (err) {
      setErrors(err.data && typeof err.data === 'object' ? err.data : { detail: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={initial ? 'Изменить операцию' : 'Новая операция'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <div className="segmented" role="tablist">
          <button type="button" className={form.type === 'expense' ? 'active expense' : ''} onClick={() => switchType('expense')}>Расход</button>
          <button type="button" className={form.type === 'income' ? 'active income' : ''} onClick={() => switchType('income')}>Доход</button>
        </div>

        <Field label="Сумма, сом" error={errors.amount}>
          <input type="number" inputMode="decimal" min="0.01" step="0.01" required autoFocus
            value={form.amount} onChange={set('amount')} placeholder="0" />
        </Field>

        <Field label="Категория" error={errors.category}>
          <div className="chips">
            {options.map((c) => (
              <button type="button" key={c.id}
                className={`chip ${String(form.category) === String(c.id) ? 'selected' : ''}`}
                style={{ '--chip': c.color }}
                onClick={() => setForm((f) => ({ ...f, category: c.id }))}>
                <span aria-hidden>{c.icon}</span> {c.name}
              </button>
            ))}
            {categories && !options.length && <small className="muted">Нет категорий этого типа</small>}
          </div>
        </Field>

        <div className="row">
          <Field label="Дата" error={errors.date}>
            <input type="date" required value={form.date} onChange={set('date')} />
          </Field>
          <Field label="Комментарий" error={errors.description}>
            <input value={form.description} onChange={set('description')} maxLength={255} placeholder="Необязательно" />
          </Field>
        </div>

        {(errors.detail || errors.non_field_errors) && (
          <div className="alert">{errors.detail || errors.non_field_errors}</div>
        )}

        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Отмена</button>
          <button className="btn primary" disabled={saving || !form.category}>
            {saving ? 'Сохраняю…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
