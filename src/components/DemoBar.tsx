import { SCENARIOS } from '../domain/scenarios'
import type { Stage } from '../domain/types'

/** Полоса для проверяющего: переключает состояния заявки. В настоящем кабинете ее нет. */
export function DemoBar({ current, onSelect }: { current: Stage; onSelect: (id: Stage) => void }) {
  return (
    <div className="demo" role="region" aria-label="Демо-режим">
      <div className="container demo__inner">
        <span className="demo__title">
          <b>Демо</b> · состояние заявки
        </span>
        <div className="demo__tabs" role="tablist" aria-label="Состояние заявки">
          {SCENARIOS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === current}
              className={s.id === current ? 'demo__tab is-active' : 'demo__tab'}
              onClick={() => onSelect(s.id)}
            >
              {i + 1}. {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
