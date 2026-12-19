import type { StatusView } from '../domain/status'
import type { Order } from '../domain/types'
import { InvoiceButton } from './InvoiceButton'

/** Деньги: итог, статус оплаты и счет. Отдельно от статуса обработки. */
export function SummaryCard({ view, order }: { view: StatusView; order: Order }) {
  const { total, payment } = view
  // Если кнопка счета уже стоит в блоке действия, здесь она второстепенная.
  const primary = view.action.cta === null
  return (
    <section className="card summary" aria-label="Сумма и оплата">
      <p className="label">{total.label}</p>
      {total.amount ? (
        <p className="summary__amount">
          {total.amount}
          {total.preliminary && <span className="badge badge--attention">может измениться</span>}
        </p>
      ) : (
        <p className="summary__amount summary__amount--empty">Пока не рассчитана</p>
      )}
      <p className="summary__scope">{total.scope}</p>
      {total.hint && <p className="summary__hint">{total.hint}</p>}

      <div className="summary__row">
        <span className="summary__key">Оплата</span>
        <span className={`badge badge--${payment.tone}`}>{payment.label}</span>
      </div>
      <p className="summary__hint">{payment.hint}</p>

      <div className="summary__invoice">
        {order.invoice && view.invoice ? (
          <>
            <InvoiceButton invoice={order.invoice} label={view.invoice.label} primary={primary} />
            {view.invoice.notes.map((note) => (
              <p key={note} className="summary__caption">{note}</p>
            ))}
          </>
        ) : (
          <p className="summary__caption">Счет появится здесь, когда подберем товары.</p>
        )}
      </div>
    </section>
  )
}
