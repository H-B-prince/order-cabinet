import { STAGES } from './stages'
import type { Order, OrderItem, OrderState, PaymentStatus, Stage } from './types'

/**
 * Демо-состояния заявки. В учебных данных заявка есть только в одном состоянии
 * (идет подбор, 9 из 10). Остальные получаем из нее же, меняя этап и статус оплаты.
 * Товары, цены и статус десятой позиции остаются как в данных, поэтому экран
 * в любом состоянии совпадает с учебным PDF-счетом. Исключение одно: на этапе
 * «Заявка принята» предложений еще нет, и они из строк убраны.
 */

const PAYMENT: Record<Stage, PaymentStatus> = {
  received: 'unpaid',
  matching: 'unpaid',
  offer_ready: 'unpaid',
  confirmed: 'unpaid',
  assembling: 'paid',
  shipped: 'paid',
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

export function buildScenario(stage: Stage, base: Order): OrderState {
  if (stage === 'received') {
    return {
      stage,
      order: {
        ...base,
        processedCount: 0,
        totalKopecks: 0,
        invoice: null,
        items: base.items.map(withoutOffer),
      },
    }
  }
  return { stage, order: { ...base, paymentStatus: PAYMENT[stage] } }
}

/** Состояние, которое соответствует учебным данным как есть. */
export const DEFAULT_STAGE: Stage = 'matching'

/** Этап из адреса страницы. Неизвестное значение заменяется учебным состоянием. */
export function parseStage(value: string | null | undefined): Stage {
  return STAGES.find((s) => s.id === value)?.id ?? DEFAULT_STAGE
}
