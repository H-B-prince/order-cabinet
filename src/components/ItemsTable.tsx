import { formatMoney } from '../domain/money'
import { shippingLabel, type StatusView } from '../domain/status'
import { calcTotals, isPriced } from '../domain/totals'
import type { OrderItem, OrderState, Stage } from '../domain/types'

/**
 * Позиции заявки. Одна разметка на оба экрана: на компьютере это таблица,
 * на телефоне CSS превращает строки в карточки, подписи берутся из data-label.
 */
export function ItemsTable({ state, view }: { state: OrderState; view: StatusView }) {
  const { order, stage } = state
  const t = calcTotals(order)
  return (
    <section className="card items" aria-labelledby="items-title">
      <div className="items__head">
        <h2 id="items-title">Позиции заявки</h2>
        <p className="items__counts">
          {t.pricedCount === 0 ? `Всего ${t.totalCount}, подбор еще не начался` : `Подобрано ${t.pricedCount} из ${t.totalCount}`}
        </p>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th scope="col" className="col-num">№</th>
            <th scope="col">В вашей заявке</th>
            <th scope="col">Предлагаем</th>
            <th scope="col" className="num">Кол-во</th>
            <th scope="col" className="num">Цена</th>
            <th scope="col" className="num">Сумма</th>
            <th scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <Row key={item.id} item={item} stage={stage} pendingRow={view.pendingRow} />
          ))}
        </tbody>
        {view.total.amount && (
          <tfoot>
            <tr>
              <th scope="row" colSpan={5} className="table__total-label">
                {view.total.label}
                <span className="table__total-scope">{view.total.scope}</span>
              </th>
              <td className="num table__total" colSpan={2}>{view.total.amount}</td>
            </tr>
          </tfoot>
        )}
      </table>
      {view.itemsNote && <p className="items__hint">{view.itemsNote}</p>}
    </section>
  )
}

function Row({ item, stage, pendingRow }: { item: OrderItem; stage: Stage; pendingRow: StatusView['pendingRow'] }) {
  if (isPriced(item)) {
    return (
      <tr>
        <td className="col-num" data-label="Позиция">{item.id}</td>
        <td className="cell-name cell-name--client" data-label="В вашей заявке">{item.clientName}</td>
        <td className="cell-name cell-name--supplier" data-label="Предлагаем">
          {item.supplierName}
          {item.supplierSku && <span className="sku">арт. {item.supplierSku}</span>}
        </td>
        <td className="num nowrap" data-label="Количество">{item.quantity} {item.unit}</td>
        <td className="num nowrap" data-label="Цена за единицу">{formatMoney(item.unitPriceKopecks)}</td>
        <td className="num nowrap strong" data-label="Сумма">{formatMoney(item.lineTotalKopecks)}</td>
        <td className="cell-ship" data-label="Отгрузка">{shippingLabel(item, stage)}</td>
      </tr>
    )
  }
  // Строка без предложения: в денежных ячейках стоит текст или прочерк, но не 0 ₽.
  return (
    <tr className={`row--pending row--${pendingRow.tone}`}>
      <td className="col-num" data-label="Позиция">{item.id}</td>
      <td className="cell-name cell-name--client" data-label="В вашей заявке">{item.clientName}</td>
      <td className="cell-name" data-label="Предлагаем">
        <span className={`badge badge--${pendingRow.tone}`}>{pendingRow.badge}</span>
        <span className="pending-text">{pendingRow.text}</span>
      </td>
      <td className="num nowrap" data-label="Количество">{item.quantity} {item.unit}</td>
      <td className="num muted" data-label="Цена за единицу">{pendingRow.price}</td>
      <td className="num muted" data-label="Сумма">{pendingRow.sum}</td>
      <td className="cell-ship muted" data-label="Отгрузка">{pendingRow.shipping}</td>
    </tr>
  )
}
