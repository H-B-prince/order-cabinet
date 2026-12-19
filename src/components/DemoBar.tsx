import { parseStage } from '../domain/scenarios'
import { STAGES } from '../domain/stages'
import type { Stage } from '../domain/types'

/** Полоса для проверяющего: переключает состояния заявки. В настоящем кабинете ее нет. */
export function DemoBar({ current, onSelect }: { current: Stage; onSelect: (stage: Stage) => void }) {
  return (
    <nav className="demo" aria-label="Демо: состояние заявки">
      <div className="container demo__inner">
        <span className="demo__title">
          <b>Демо</b> · состояние заявки
        </span>
        {/* На узком экране шесть кнопок не помещаются в строку, там вместо них список */}
        <select
          className="demo__select"
          aria-label="Состояние заявки"
          value={current}
          onChange={(e) => onSelect(parseStage(e.target.value))}
        >
          {STAGES.map((s, i) => (
            <option key={s.id} value={s.id}>
              {i + 1}. {s.name}
            </option>
          ))}
        </select>
        <div className="demo__list">
          {STAGES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={s.id === current}
              className={s.id === current ? 'demo__btn is-active' : 'demo__btn'}
              onClick={() => onSelect(s.id)}
            >
              {i + 1}. {s.name}
            </button>
          ))}
        </div>
      </div>
    </nav>
  )
}
