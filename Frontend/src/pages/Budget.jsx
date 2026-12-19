import { useEffect, useState } from 'react'
import { api } from '../api'
import { BudgetBar, Empty, ErrorBox, Loader, MonthPicker } from '../components/ui'
import { currentMonth, money, monthLabel } from '../format'
import { useApi } from '../hooks'

export default function Budget() {
  const [month, setMonth] = useState(currentMonth())
  const summary = useApi('/stats/summary/', { month })
  const history = useApi('/stats/monthly/', { months: 12 })
  const [amount, setAmount] = useState('')
  const [msg, setMsg] = useState(null)
  const [saving, setSaving] = useState(false)

  const budget = summary.data?.budget
  const budgetAmount = budget?.amount
  useEffect(() => { setAmount(budgetAmount ? String(Number(budgetAmount)) : '') }, [budgetAmount, month])
  useEffect(() => { setMsg(null) }, [month])

  async function save(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await api('/budgets/current/', { method: 'PUT', params: { month }, body: { amount } })
      setMsg({ ok: true, text: 'Бюджет сохранён.' })
      summary.reload(); history.reload()
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Удалить бюджет на ${monthLabel(month)}?`)) return
    await api(`/budgets/${budget.id}/`, { method: 'DELETE' })
    summary.reload(); history.reload()
  }

  async function copyPrev() {
    const prev = history.data?.items.filter((i) => i.budget && i.month < month).pop()
    if (prev) setAmount(String(Number(prev.budget)))
  }

  const withBudget = (history.data?.items || []).filter((i) => i.budget).reverse()

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Месячный бюджет</h1>
          <p className="muted">Лимит расходов на месяц</p>
        </div>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      <ErrorBox error={summary.error} />
      <div className="grid-2">
        <div className="card">
          <h3>{monthLabel(month)}</h3>
          {!summary.data ? <Loader /> : (
            <form onSubmit={save} className="form">
              <label className="field">
                <span>Сумма бюджета, сом</span>
                <input type="number" min="1" step="0.01" required value={amount}
                  onChange={(e) => setAmount(e.target.value)} placeholder="Например, 40000" />
              </label>
              {msg && <div className={`alert ${msg.ok ? 'ok' : ''}`}>{msg.text}</div>}
              <div className="form-actions start">
                <button className="btn primary" disabled={saving}>{budget ? 'Обновить' : 'Установить'}</button>
                {!budget && withBudget.length > 0 && (
                  <button type="button" className="btn ghost" onClick={copyPrev}>Как в прошлый раз</button>
                )}
                {budget && <button type="button" className="btn ghost danger-text" onClick={remove}>Удалить</button>}
              </div>
            </form>
          )}
        </div>

        <div className="card">
          <h3>Состояние</h3>
          {budget ? (
            <>
              <BudgetBar budget={budget} />
              <div className="budget-facts">
                <div><span className="muted">Осталось</span><strong>{money(budget.remaining)}</strong></div>
                <div><span className="muted">В день</span><strong>{money(budget.daily_allowance)}</strong></div>
                <div><span className="muted">Доходы месяца</span><strong className="income">{money(summary.data.month_income)}</strong></div>
              </div>
            </>
          ) : <Empty>Задайте бюджет, чтобы видеть остаток и дневной лимит.</Empty>}
        </div>
      </div>

      <div className="card">
        <h3>История бюджетов</h3>
        {withBudget.length ? (
          <table className="table">
            <thead><tr><th>Месяц</th><th>Бюджет</th><th>Потрачено</th><th>Разница</th></tr></thead>
            <tbody>
              {withBudget.map((i) => {
                const diff = Number(i.budget) - Number(i.expense)
                return (
                  <tr key={i.month}>
                    <td>{monthLabel(i.month)}</td>
                    <td>{money(i.budget)}</td>
                    <td>{money(i.expense)}</td>
                    <td className={diff < 0 ? 'expense' : 'income'}>{money(diff, { sign: true })}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : <Empty>Пока нет бюджетов.</Empty>}
      </div>
    </div>
  )
}
