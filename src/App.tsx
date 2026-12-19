import { useEffect, useMemo, useState } from 'react'
import { loadOrder } from './api/orderApi'
import { DemoBar } from './components/DemoBar'
import { ItemsTable } from './components/ItemsTable'
import { PayerCard } from './components/PayerCard'
import { StatusCard } from './components/StatusCard'
import { SummaryCard } from './components/SummaryCard'
import { plural } from './domain/money'
import { findScenario } from './domain/scenarios'
import { describe } from './domain/status'
import type { Order, OrderState } from './domain/types'
import { useScenario } from './useScenario'

type Load = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; order: Order }

export default function App() {
  const [load, setLoad] = useState<Load>({ kind: 'loading' })
  const [scenarioId, selectScenario] = useScenario()

  useEffect(() => {
    loadOrder()
      .then((order) => setLoad({ kind: 'ready', order }))
      .catch((e: unknown) =>
        setLoad({ kind: 'error', message: e instanceof Error ? e.message : 'Неизвестная ошибка' }),
      )
  }, [])

  const state = useMemo(
    () => (load.kind === 'ready' ? findScenario(scenarioId).build(load.order) : null),
    [load, scenarioId],
  )

  return (
    <>
      <DemoBar current={scenarioId} onSelect={selectScenario} />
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
            {load.message}. Обновите страницу.
          </p>
        )}
        {state && (
          <Page
            state={state}
            onConfirm={() => {
              selectScenario('confirmed')
              window.scrollTo({ top: 0, behavior: 'smooth' })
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
  const view = describe(state)
  const { order } = state
  return (
    <>
      <div className="page-head">
        <h1>Заявка №{order.number}</h1>
        <p className="page-head__sub">
          {order.payer.name} · в заявке {order.items.length} {plural(order.items.length, ['позиция', 'позиции', 'позиций'])}
        </p>
      </div>
      <div className="layout">
        <div className="layout__status">
          <StatusCard view={view} order={order} onConfirm={onConfirm} />
        </div>
        <div className="layout__summary">
          <SummaryCard view={view} order={order} />
        </div>
        <div className="layout__payer">
          <PayerCard payer={order.payer} orderNumber={order.number} />
        </div>
        <div className="layout__items">
          <ItemsTable state={state} view={view} />
        </div>
      </div>
    </>
  )
}
