import { useEffect, useState } from 'react'
import { api } from '../api'
import TransactionForm from '../components/TransactionForm'
import TransactionList from '../components/TransactionList'
import { Empty, ErrorBox, Loader, MonthPicker } from '../components/ui'
import { currentMonth, money } from '../format'
import { useApi } from '../hooks'

export default function Transactions() {
  const [month, setMonth] = useState(currentMonth())
  const [allTime, setAllTime] = useState(false)
  const [type, setType] = useState('')
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [ordering, setOrdering] = useState('-date')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => setQuery(search), 300)
    return () => clearTimeout(t)
  }, [search])

  const params = { month: allTime ? '' : month, type, category, search: query, ordering, page }
  const list = useApi('/transactions/', params)
  const cats = useApi('/categories/')

  const resetPage = (fn) => (v) => { fn(v); setPage(1) }

  async function remove(t) {
    if (!window.confirm(`Удалить операцию на ${money(t.amount)}?`)) return
    try {
      await api(`/transactions/${t.id}/`, { method: 'DELETE' })
      list.reload()
    } catch (err) {
      window.alert(err.message)
    }
  }

  const pageItems = list.data?.results || []
  const pages = list.data ? Math.max(1, Math.ceil(list.data.count / 20)) : 1

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Операции</h1>
          <p className="muted">Все доходы и расходы</p>
        </div>
        <button className="btn primary" onClick={() => setEditing({})}>+ Добавить</button>
      </div>

      <div className="card filters">
        {!allTime && <MonthPicker value={month} onChange={resetPage(setMonth)} />}
        <label className="check">
          <input type="checkbox" checked={allTime} onChange={(e) => resetPage(setAllTime)(e.target.checked)} />
          За всё время
        </label>
        <select value={type} onChange={(e) => { resetPage(setType)(e.target.value); setCategory('') }} aria-label="Тип">
          <option value="">Все типы</option>
          <option value="income">Доходы</option>
          <option value="expense">Расходы</option>
        </select>
        <select value={category} onChange={(e) => resetPage(setCategory)(e.target.value)} aria-label="Категория">
          <option value="">Все категории</option>
          {(cats.data || []).filter((c) => !type || c.type === type).map((c) => (
            <option key={c.id} value={c.id}>{c.icon} {c.name}{type ? '' : c.type === 'income' ? ' (доход)' : ''}</option>
          ))}
        </select>
        <select value={ordering} onChange={(e) => resetPage(setOrdering)(e.target.value)} aria-label="Сортировка">
          <option value="-date">Сначала новые</option>
          <option value="date">Сначала старые</option>
          <option value="-amount">Сначала крупные</option>
          <option value="amount">Сначала мелкие</option>
        </select>
        <input className="search" type="search" placeholder="Поиск по комментарию…" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
      </div>

      <ErrorBox error={list.error} />
      <div className="card">
        {list.loading && !list.data ? <Loader /> : pageItems.length ? (
          <>
            <div className="list-summary">
              <span>Найдено: <strong>{list.data.count}</strong></span>
              {pages > 1 && <span>Страница {page} из {pages}</span>}
            </div>
            <TransactionList items={pageItems} onEdit={setEditing} onDelete={remove} />
            {pages > 1 && (
              <div className="pager">
                <button className="btn ghost small" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Назад</button>
                <span>{page} / {pages}</span>
                <button className="btn ghost small" disabled={page >= pages} onClick={() => setPage(page + 1)}>Вперёд →</button>
              </div>
            )}
          </>
        ) : <Empty>Ничего не найдено.</Empty>}
      </div>

      {editing && (
        <TransactionForm initial={editing.id ? editing : null} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); list.reload() }} />
      )}
    </div>
  )
}
