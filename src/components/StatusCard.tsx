import { useState } from 'react'
import { STAGES } from '../domain/stages'
import type { StatusView } from '../domain/status'
import type { Order } from '../domain/types'
import { ConfirmDialog } from './ConfirmDialog'
import { InvoiceButton } from './InvoiceButton'

export function StatusCard({ view, order, onConfirm }: { view: StatusView; order: Order; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  const [declined, setDeclined] = useState(false)
  const next = STAGES[view.currentStep + 1]

  return (
    <section className="card status" aria-labelledby="status-title">
      <p className="label">Статус заявки</p>
      {/* tabIndex нужен, чтобы после подтверждения заказа перевести сюда фокус */}
      <h2 id="status-title" className="status__title" tabIndex={-1}>{view.title}</h2>
      <p className="status__text">{view.text}</p>
      {/* На телефоне блок с суммой стоит ниже первого экрана, поэтому главное о деньгах повторено здесь */}
      {view.total.amount && (
        <p className="status__money">
          {view.total.label}: {view.total.amount} <span>· {view.payment.label.toLowerCase()}</span>
        </p>
      )}

      <p className="steps-short">
        {view.allDone
          ? `Все ${STAGES.length} этапов пройдены`
          : `Этап ${view.currentStep + 1} из ${STAGES.length}${next ? `, дальше «${next.name}»` : ''}`}
      </p>
      <ol className="steps">
        {STAGES.map((stage, i) => {
          const state = view.allDone || i < view.currentStep ? 'done' : i === view.currentStep ? 'current' : 'next'
          return (
            <li key={stage.id} className={`steps__item is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="steps__dot" aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
              <span className="steps__label">
                {stage.name}
                <span className="visually-hidden">
                  {state === 'done' ? ' (пройдено)' : state === 'current' ? ' (сейчас)' : ' (впереди)'}
                </span>
                {state === 'current' && view.stepNote && <span className="steps__note">{view.stepNote}</span>}
                {state === 'done' && stage.id === 'matching' && view.matchingNote && (
                  <span className="steps__note steps__note--muted">{view.matchingNote}</span>
                )}
              </span>
            </li>
          )
        })}
      </ol>

      <div className={view.action.required ? 'action action--required' : 'action'}>
        {view.action.required && <p className="action__flag">Нужно ваше действие</p>}
        <h3 className="action__title">{view.action.title}</h3>
        <p className="action__text">{view.action.text}</p>
        {view.action.cta === 'confirm' && (
          <div className="action__buttons">
            <button type="button" className="btn btn--primary" onClick={() => setAsking(true)}>
              Подтвердить заказ
            </button>
            <button type="button" className="btn" aria-expanded={declined} onClick={() => setDeclined((v) => !v)}>
              Предложение не подходит
            </button>
          </div>
        )}
        {view.action.cta === 'confirm' && declined && (
          <p className="action__demo" role="status">
            В прототипе отказ никуда не отправляется. В настоящем кабинете заявка вернулась бы менеджеру
            с вашим комментарием, и вы получили бы новое предложение.
          </p>
        )}
        {view.action.cta === 'invoice' && order.invoice && view.invoice && (
          <div className="action__buttons">
            <InvoiceButton invoice={order.invoice} label={view.invoice.label} primary />
          </div>
        )}
        {view.action.demoNote && <p className="action__demo">{view.action.demoNote}</p>}
      </div>

      <ConfirmDialog
        open={asking}
        summary={view.confirm.summary}
        excluded={view.confirm.excluded}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          onConfirm()
        }}
      />
    </section>
  )
}
