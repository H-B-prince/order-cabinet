import { useEffect, useMemo, useState } from 'react'
import { loadOrder } from './api/orderApi'
import { DemoBar } from './components/DemoBar'
import { ItemsTable } from './components/ItemsTable'
import { PayerCard } from './components/PayerCard'
import { StatusCard } from './components/StatusCard'
import { SummaryCard } from './components/SummaryCard'
import { plural } from './domain/money'
import { buildScenario } from './domain/scenarios'
import { buildStatusView } from './domain/status'
import { findDataIssues } from './domain/totals'
import type { Order, OrderState } from './domain/types'
import { useScenario } from './useScenario'

type Load = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; order: Order }

export default function App() {
  const [load, setLoad] = useState<Load>({ kind: 'loading' })
  const [stage, selectStage] = useScenario()

  useEffect(() => {
    loadOrder()
      .then((order) => {
        // Если суммы в данных не сходятся, лучше не показать заявку вовсе, чем показать неверный итог.
        const issues = findDataIssues(order)
        setLoad(
          issues.length > 0
            ? { kind: 'error', message: `Данные заявки не сходятся (${issues.join('; ')})` }
            : { kind: 'ready', order },
        )
      })
      .catch((e: unknown) =>
        setLoad({ kind: 'error', message: e instanceof Error ? e.message : 'Неизвестная ошибка' }),
      )
  }, [])

  const state = useMemo(
    () => (load.kind === 'ready' ? buildScenario(stage, load.order) : null),
    [load, stage],
  )

  return (
    <>
      <DemoBar current={stage} onSelect={selectStage} />
      <header className="topbar">
        <div className="container topbar__inner">
          <span className="brand">
            <span className="brand__mark" aria-hidden="true" />
            Кабинет покупателя
          </span>
          {state && <span className="topbar__user">{state.order.payer.name}</span>}
        </div>
      </header>

      <main className="container">
        {load.kind === 'loading' && <p className="placeholder">Загружаем заявку…</p>}
        {load.kind === 'error' && (
          <p className="placeholder placeholder--error" role="alert">
            {load.message}. Обновите страницу или напишите менеджеру.
          </p>
        )}
        {state && (
          <Page
            state={state}
            onConfirm={() => {
              selectStage('confirmed')
              const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
              window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
              // Карточка статуса перерисовывается, фокус иначе остался бы на закрытом окне.
              // Переводим его на новый заголовок, чтобы экранный диктор прочитал результат.
              requestAnimationFrame(() => document.getElementById('status-title')?.focus({ preventScroll: true }))
            }}
          />
        )}
      </main>

      <footer className="container footer">
        Учебный прототип. Реквизиты, товары и счет вымышленные и не предназначены для оплаты.
      </footer>
    </>
  )
}

function Page({ state, onConfirm }: { state: OrderState; onConfirm: () => void }) {
  const view = buildStatusView(state)
  const { order } = state
  const count = order.items.length
  return (
    <>
      <div className="page-head">
        <h1>Заявка №{order.number}</h1>
        <p className="page-head__sub">
          {order.payer.name} · в заявке {count} {plural(count, ['позиция', 'позиции', 'позиций'])}
        </p>
      </div>
      <div className="layout">
        <div className="layout__status">
          {/* key сбрасывает раскрытые подсказки при смене состояния */}
          <StatusCard key={state.stage} view={view} order={order} onConfirm={onConfirm} />
        </div>
        <div className="layout__summary">
          <SummaryCard view={view} order={order} />
        </div>
        <div className="layout__items">
          <ItemsTable state={state} view={view} />
        </div>
        <div className="layout__payer">
          <PayerCard payer={order.payer} orderNumber={order.number} />
        </div>
      </div>
    </>
  )
}
