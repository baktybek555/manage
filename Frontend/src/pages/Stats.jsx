import { useState } from 'react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { Empty, ErrorBox, Loader, MonthPicker } from '../components/ui'
import { compact, currentMonth, money, monthLabel } from '../format'
import { useApi } from '../hooks'

const INCOME = '#16a34a'
const EXPENSE = '#e11d48'

export default function Stats() {
  const [month, setMonth] = useState(currentMonth())
  const [type, setType] = useState('expense')
  const [range, setRange] = useState(6)
  const monthly = useApi('/stats/monthly/', { month, months: range })
  const byCat = useApi('/stats/by-category/', { month, type })
  const daily = useApi('/stats/daily/', { month })

  const monthlyData = (monthly.data?.items || []).map((i) => ({
    name: monthLabel(i.month, true),
    Доходы: Number(i.income),
    Расходы: Number(i.expense),
  }))

  let running = 0
  const dailyData = (daily.data?.items || []).map((d) => {
    running += Number(d.expense)
    return { day: Number(d.date.slice(8)), Расходы: Number(d.expense), Накопительно: running }
  })

  const totals = (monthly.data?.items || []).reduce(
    (a, i) => ({ income: a.income + Number(i.income), expense: a.expense + Number(i.expense) }),
    { income: 0, expense: 0 },
  )
  const nonEmpty = (monthly.data?.items || []).filter((i) => Number(i.expense) > 0).length || 1

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Статистика</h1>
          <p className="muted">Куда уходят деньги</p>
        </div>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      <ErrorBox error={monthly.error || byCat.error} />

      <div className="cards three">
        <div className="card stat"><span className="stat-label">Доходы за {range} мес.</span><span className="stat-value income">{money(totals.income)}</span></div>
        <div className="card stat"><span className="stat-label">Расходы за {range} мес.</span><span className="stat-value expense">{money(totals.expense)}</span></div>
        <div className="card stat"><span className="stat-label">Средний расход в месяц</span><span className="stat-value">{money(totals.expense / nonEmpty)}</span></div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Доходы и расходы по месяцам</h3>
          <select value={range} onChange={(e) => setRange(Number(e.target.value))} aria-label="Период">
            <option value={3}>3 месяца</option>
            <option value={6}>6 месяцев</option>
            <option value={12}>12 месяцев</option>
          </select>
        </div>
        {!monthly.data ? <Loader /> : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthlyData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis tickFormatter={compact} tickLine={false} axisLine={false} width={44} />
              <Tooltip formatter={(v) => money(v)} cursor={{ fill: '#f1f5f9' }} />
              <Legend />
              <Bar dataKey="Доходы" fill={INCOME} radius={[6, 6, 0, 0]} maxBarSize={36} />
              <Bar dataKey="Расходы" fill={EXPENSE} radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <h3>По категориям — {monthLabel(month)}</h3>
            <div className="segmented small">
              <button className={type === 'expense' ? 'active expense' : ''} onClick={() => setType('expense')}>Расходы</button>
              <button className={type === 'income' ? 'active income' : ''} onClick={() => setType('income')}>Доходы</button>
            </div>
          </div>
          {!byCat.data ? <Loader /> : byCat.data.items.length ? (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={byCat.data.items} dataKey={(d) => Number(d.total)} nameKey="name"
                    innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none">
                    {byCat.data.items.map((c) => <Cell key={c.category_id} fill={c.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => money(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="cat-bars">
                {byCat.data.items.map((c) => (
                  <div className="cat-bar" key={c.category_id}>
                    <div className="cat-bar-top">
                      <span>{c.icon} {c.name}</span>
                      <span><strong>{money(c.total)}</strong> <span className="muted">· {c.percent}%</span></span>
                    </div>
                    <div className="cat-bar-track"><div style={{ width: `${c.percent}%`, background: c.color }} /></div>
                  </div>
                ))}
              </div>
            </>
          ) : <Empty>Нет данных за этот месяц.</Empty>}
        </div>

        <div className="card">
          <h3>Расходы по дням — {monthLabel(month)}</h3>
          {!daily.data ? <Loader /> : running > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={dailyData}>
                <defs>
                  <linearGradient id="cum" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} interval={4} />
                <YAxis tickFormatter={compact} tickLine={false} axisLine={false} width={44} />
                <Tooltip formatter={(v) => money(v)} labelFormatter={(d) => `${d} число`} />
                <Legend />
                <Area type="monotone" dataKey="Накопительно" stroke="#6366f1" fill="url(#cum)" strokeWidth={2} />
                <Area type="step" dataKey="Расходы" stroke={EXPENSE} fill="none" strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          ) : <Empty>Расходов в этом месяце нет.</Empty>}
        </div>
      </div>
    </div>
  )
}
