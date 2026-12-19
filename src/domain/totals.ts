import type { Order, OrderItem } from './types'

export interface Totals {
  totalCount: number
  /** Позиции с предложением и ценой. Только они входят в сумму. */
  pricedCount: number
  pendingCount: number
  /** Сумма по оцененным позициям, считается из строк, а не берется готовой. */
  sumKopecks: number
}

export type PricedItem = OrderItem & {
  supplierName: string
  unitPriceKopecks: number
  lineTotalKopecks: number
}

/** У строки есть все, что нужно, чтобы показать предложение и посчитать сумму. */
export function isPriced(item: OrderItem): item is PricedItem {
  return (
    item.status === 'matched' &&
    item.supplierName !== null &&
    item.unitPriceKopecks !== null &&
    item.lineTotalKopecks !== null
  )
}

export function calcTotals(order: Order): Totals {
  const priced = order.items.filter(isPriced)
  return {
    totalCount: order.items.length,
    pricedCount: priced.length,
    pendingCount: order.items.length - priced.length,
    sumKopecks: priced.reduce((sum, i) => sum + i.lineTotalKopecks, 0),
  }
}

/**
 * Сверка данных заявки. Возвращает список расхождений, пустой список значит, что все сходится.
 * Приложение вызывает ее сразу после загрузки и при расхождениях не показывает суммы.
 */
export function findDataIssues(order: Order): string[] {
  const issues: string[] = []
  for (const item of order.items) {
    if (item.status === 'matched' && !isPriced(item)) {
      issues.push(`Позиция ${item.id}: товар подобран, но нет названия, цены или суммы`)
      continue
    }
    if (isPriced(item) && item.unitPriceKopecks * item.quantity !== item.lineTotalKopecks) {
      issues.push(`Позиция ${item.id}: цена × количество не равна сумме строки`)
    }
  }
  if (calcTotals(order).sumKopecks !== order.totalKopecks) {
    issues.push('Сумма строк не совпадает с итогом заявки')
  }
  return issues
}
