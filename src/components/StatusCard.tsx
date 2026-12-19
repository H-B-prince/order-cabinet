import { useState } from 'react'
import { STEPS, type StatusView } from '../domain/status'
import type { Order } from '../domain/types'
import { ConfirmDialog } from './ConfirmDialog'
import { InvoiceButton } from './InvoiceButton'

export function StatusCard({ view, order, onConfirm }: { view: StatusView; order: Order; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  return (
    <section className="card status" aria-labelledby="status-title">
      <p className="eyebrow">Статус обработки</p>
      <h2 id="status-title" className="status__title">{view.title}</h2>
      <p className="status__text">{view.text}</p>

      <ol className="steps">
        {STEPS.map((label, i) => {
          const state = i < view.currentStep ? 'done' : i === view.currentStep ? 'current' : 'next'
          return (
            <li key={label} className={`steps__item is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="steps__dot" aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
              <span className="steps__label">
                {label}
                <span className="visually-hidden">
                  {state === 'done' ? ' (пройдено)' : state === 'current' ? ' (сейчас)' : ' (впереди)'}
                </span>
                {state === 'current' && view.stepNote && <span className="steps__note">{view.stepNote}</span>}
              </span>
            </li>
          )
        })}
      </ol>

      <div className={view.action.required ? 'action action--required' : 'action'}>
        <p className="action__eyebrow">{view.action.required ? 'Нужно ваше действие' : 'Что дальше'}</p>
        <h3 className="action__title">{view.action.title}</h3>
        <p className="action__text">{view.action.text}</p>
        {view.action.cta === 'confirm' && (
          <button type="button" className="btn btn--primary" onClick={() => setAsking(true)}>
            Подтвердить заказ
          </button>
        )}
        {view.action.cta === 'invoice' && order.invoice && view.invoice && (
          <InvoiceButton invoice={order.invoice} label={view.invoice.label} primary />
        )}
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
