import { dateLabel, money } from '../format'

/** Список операций, сгруппированный по датам. */
export default function TransactionList({ items, onEdit, onDelete }) {
  const groups = []
  for (const t of items) {
    const last = groups[groups.length - 1]
    if (last && last.date === t.date) last.items.push(t)
    else groups.push({ date: t.date, items: [t] })
  }

  return (
    <div className="tx-list">
      {groups.map((g) => (
        <section key={g.date}>
          <h4 className="tx-date">{dateLabel(g.date)}</h4>
          {g.items.map((t) => (
            <div className="tx" key={t.id}>
              <span className="tx-icon" style={{ '--chip': t.category_detail.color }} aria-hidden>
                {t.category_detail.icon || '•'}
              </span>
              <div className="tx-body">
                <div className="tx-cat">{t.category_detail.name}</div>
                {t.description && <div className="tx-desc">{t.description}</div>}
              </div>
              <div className={`tx-amount ${t.type}`}>
                {money(t.type === 'expense' ? -t.amount : t.amount, { sign: true })}
              </div>
              {(onEdit || onDelete) && (
                <div className="tx-actions">
                  {onEdit && <button className="icon-btn" onClick={() => onEdit(t)} aria-label="Изменить">✎</button>}
                  {onDelete && <button className="icon-btn danger" onClick={() => onDelete(t)} aria-label="Удалить">🗑</button>}
                </div>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}
