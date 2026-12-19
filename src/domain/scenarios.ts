import type { Order, OrderItem, OrderState, Stage } from './types'

/**
 * Демо-состояния заявки. В учебных данных заявка есть только в одном состоянии
 * (идет подбор, 9 из 10), остальные получаем из нее же, чтобы показать,
 * как меняется интерфейс. Цены и товары при этом не выдумываются:
 * меняются только этап, статус оплаты и статус десятой позиции.
 */
export interface Scenario {
  id: Stage
  /** Короткое имя для переключателя. */
  label: string
  build: (base: Order) => OrderState
}

function withoutOffer(item: OrderItem): OrderItem {
  return {
    ...item,
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'pending',
  }
}

/** Подбор закончен: все, что так и не подобрали, помечаем «не нашли». */
function closeMatching(base: Order): Order {
  return {
    ...base,
    items: base.items.map((item) =>
      item.status === 'pending' ? { ...item, status: 'not_found' } : item,
    ),
  }
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'received',
    label: 'Принята',
    build: (base) => ({
      stage: 'received',
      order: {
        ...base,
        processedCount: 0,
        totalKopecks: 0,
        invoice: null,
        items: base.items.map(withoutOffer),
      },
    }),
  },
  {
    id: 'matching',
    label: 'Идет подбор',
    // Учебные данные без изменений.
    build: (base) => ({ stage: 'matching', order: base }),
  },
  {
    id: 'offer_ready',
    label: 'Предложение готово',
    build: (base) => ({ stage: 'offer_ready', order: closeMatching(base) }),
  },
  {
    id: 'confirmed',
    label: 'Ждет оплаты',
    build: (base) => ({ stage: 'confirmed', order: closeMatching(base) }),
  },
  {
    id: 'assembling',
    label: 'Комплектуется',
    build: (base) => ({
      stage: 'assembling',
      order: { ...closeMatching(base), paymentStatus: 'paid' },
    }),
  },
  {
    id: 'shipped',
    label: 'Отгружен',
    build: (base) => ({
      stage: 'shipped',
      order: { ...closeMatching(base), paymentStatus: 'paid' },
    }),
  },
]

/** Состояние, которое соответствует учебным данным как есть. */
export const DEFAULT_SCENARIO: Stage = 'matching'

export function findScenario(id: string | null | undefined): Scenario {
  return (
    SCENARIOS.find((s) => s.id === id) ??
    SCENARIOS.find((s) => s.id === DEFAULT_SCENARIO)!
  )
}
