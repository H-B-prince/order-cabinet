import type { Payer } from '../domain/types'

export function PayerCard({ payer, orderNumber }: { payer: Payer; orderNumber: string }) {
  return (
    <section className="card payer" aria-labelledby="payer-title">
      <p className="eyebrow">Плательщик</p>
      <h2 id="payer-title" className="payer__name">{payer.name}</h2>
      <dl className="payer__list">
        <div><dt>Заявка</dt><dd>№{orderNumber}</dd></div>
        <div><dt>ИНН</dt><dd>{payer.inn}</dd></div>
        <div><dt>КПП</dt><dd>{payer.kpp}</dd></div>
        <div className="payer__wide"><dt>Адрес</dt><dd>{payer.address}</dd></div>
        <div className="payer__wide"><dt>Почта</dt><dd>{payer.email}</dd></div>
      </dl>
      {payer.isFictional && <p className="payer__note">{payer.note}</p>}
    </section>
  )
}
