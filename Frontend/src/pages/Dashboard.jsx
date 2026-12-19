import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { useAuth } from '../auth'
import TransactionForm from '../components/TransactionForm'
import TransactionList from '../components/TransactionList'
import { BudgetBar, Empty, ErrorBox, Loader, MonthPicker } from '../components/ui'
import { currentMonth, money } from '../format'
import { useApi } from '../hooks'

export default function Dashboard() {
  const { user } = useAuth()
  const [month, setMonth] = useState(currentMonth())
  const [adding, setAdding] = useState(null)
  const summary = useApi('/stats/summary/', { month })
  const byCat = useApi('/stats/by-category/', { month, type: 'expense' })
  const recent = useApi('/transactions/', { month, page_size: 6 })

  const reloadAll = () => { summary.reload(); byCat.reload(); recent.reload() }
  const s = summary.data

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Привет{user?.first_name ? `, ${user.first_name}` : ''}!</h1>
          <p className="muted">Ваши финансы за месяц</p>
        </div>
        <div className="head-actions">
          <MonthPicker value={month} onChange={setMonth} />
          <button className="btn income-btn" onClick={() => setAdding('income')}>+ Доход</button>
          <button className="btn primary" onClick={() => setAdding('expense')}>+ Расход</button>
        </div>
      </div>

      <ErrorBox error={summary.error} />
      {!s ? <Loader /> : (
        <>
          <div className="cards">
            <div className="card stat accent">
              <span className="stat-label">Общий баланс</span>
              <span className="stat-value">{money(s.balance)}</span>
              <span className="stat-hint">за всё время</span>
            </div>
            <div className="card stat">
              <span className="stat-label">Доходы</span>
              <span className="stat-value income">{money(s.month_income)}</span>
              <span className="stat-hint">в этом месяце</span>
            </div>
            <div className="card stat">
              <span className="stat-label">Расходы</span>
              <span className="stat-value expense">{money(s.month_expense)}</span>
              <span className="stat-hint">{s.transactions_count} операций</span>
            </div>
            <div className="card stat">
              <span className="stat-label">Итог месяца</span>
              <span className={`stat-value ${Number(s.month_balance) < 0 ? 'expense' : 'income'}`}>
                {money(s.month_balance, { sign: true })}
              </span>
              <span className="stat-hint">доходы − расходы</span>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-head">
                <h3>Бюджет месяца</h3>
                <Link to="/budget" className="link">{s.budget ? 'Изменить' : 'Задать'}</Link>
              </div>
              {s.budget ? (
                <>
                  <BudgetBar budget={s.budget} />
                  <div className="budget-facts">
                    <div>
                      <span className="muted">Осталось</span>
                      <strong className={Number(s.budget.remaining) < 0 ? 'expense' : ''}>{money(s.budget.remaining)}</strong>
                    </div>
                    <div>
                      <span className="muted">Можно тратить в день</span>
                      <strong>{money(s.budget.daily_allowance)}</strong>
                    </div>
                    <div>
                      <span className="muted">Дней осталось</span>
                      <strong>{s.budget.days_left}</strong>
                    </div>
                  </div>
                  {s.budget.status === 'exceeded' && <div className="alert">Бюджет превышен на {money(-s.budget.remaining)}.</div>}
                  {s.budget.status === 'warning' && <div className="alert warn">Потрачено больше 80% бюджета.</div>}
                </>
              ) : (
                <Empty>Бюджет на этот месяц не задан. <Link to="/budget" className="link">Задать бюджет</Link></Empty>
              )}
            </div>

            <div className="card">
              <div className="card-head">
                <h3>Расходы по категориям</h3>
                <Link to="/stats" className="link">Подробнее</Link>
              </div>
              {byCat.data?.items.length ? (
                <div className="pie-wrap">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={byCat.data.items} dataKey={(d) => Number(d.total)} nameKey="name"
                        innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none">
                        {byCat.data.items.map((c) => <Cell key={c.category_id} fill={c.color} />)}
                      </Pie>
                      <Tooltip formatter={(v) => money(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                  <ul className="legend">
                    {byCat.data.items.slice(0, 6).map((c) => (
                      <li key={c.category_id}>
                        <span className="dot" style={{ background: c.color }} />
                        <span className="legend-name">{c.name}</span>
                        <span className="muted">{c.percent}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : <Empty>Расходов в этом месяце пока нет.</Empty>}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Последние операции</h3>
              <Link to="/transactions" className="link">Все операции</Link>
            </div>
            {recent.data?.results.length
              ? <TransactionList items={recent.data.results} />
              : <Empty>Операций пока нет — добавьте первую.</Empty>}
          </div>
        </>
      )}

      {adding && (
        <TransactionForm defaultType={adding} onClose={() => setAdding(null)}
          onSaved={() => { setAdding(null); reloadAll() }} />
      )}
    </div>
  )
}
