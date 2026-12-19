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
          Подобрано {t.pricedCount} из {t.totalCount}
          {t.pendingCount > 0 && <span className="badge badge--attention">в подборе: {t.pendingCount}</span>}
          {t.notFoundCount > 0 && <span className="badge badge--neutral">не нашли: {t.notFoundCount}</span>}
        </p>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th scope="col" className="col-num">№</th>
            <th scope="col">Вы просили и что мы предлагаем</th>
            <th scope="col" className="num">Кол-во</th>
            <th scope="col" className="num">Цена</th>
            <th scope="col" className="num">Сумма</th>
            <th scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <Row key={item.id} item={item} stage={stage} />
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={4} className="table__total-label">
              {view.total.label}
              <span className="table__total-scope">{view.total.scope}</span>
            </th>
            <td className="num table__total" colSpan={2}>
              {view.total.amount ?? 'Пока не рассчитана'}
            </td>
          </tr>
        </tfoot>
      </table>
      {view.total.hint && <p className="items__hint">{view.total.hint}</p>}
    </section>
  )
}

function Row({ item, stage }: { item: OrderItem; stage: Stage }) {
  const priced = isPriced(item)
  const shipping = shippingLabel(item, stage)
  const rowClass = priced ? undefined : `row--${item.status}`
  // Для строки без предложения в денежных ячейках стоит текст, а не 0 ₽ и не пустота.
  const noPrice = item.status === 'pending' ? 'Появится после подбора' : 'Нет предложения'
  const noSum = 'В итог не входит'

  return (
    <tr className={rowClass}>
      <td className="col-num" data-label="Позиция">{item.id}</td>
      <td className="cell-names">
        <div className="names">
          <div className="names__line">
            <span className="names__tag">В вашей заявке</span>
            <span className="names__client">{item.clientName}</span>
          </div>
          <div className="names__line">
            <span className="names__tag">{priced ? 'Предлагаем' : 'Предложение'}</span>
            {priced ? (
              <span className="names__supplier">
                {item.supplierName}
                {item.supplierSku && <span className="names__sku">арт. {item.supplierSku}</span>}
              </span>
            ) : item.status === 'pending' ? (
              <span className="names__pending">
                <span className="badge badge--attention">Подбираем</span>
                Ищем товар у поставщиков. Цена и срок появятся, когда найдем.
              </span>
            ) : (
              <span className="names__pending">
                <span className="badge badge--neutral">Не нашли</span>
                У поставщиков такого товара нет. В заказ позиция не вошла.
              </span>
            )}
          </div>
        </div>
      </td>
      <td className="num nowrap" data-label="Количество">
        {item.quantity} {item.unit}
      </td>
      <td className="num nowrap" data-label="Цена за единицу">
        {priced ? formatMoney(item.unitPriceKopecks) : <span className="muted">{noPrice}</span>}
      </td>
      <td className="num nowrap strong" data-label="Сумма">
        {priced ? formatMoney(item.lineTotalKopecks) : <span className="muted">{noSum}</span>}
      </td>
      <td data-label="Отгрузка">{shipping ?? <span className="muted">{item.status === 'pending' ? 'Срок пока неизвестен' : 'Не поставляется'}</span>}</td>
    </tr>
  )
}
