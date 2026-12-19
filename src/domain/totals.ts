import type { Order, OrderItem } from './types'

export interface Totals {
  totalCount: number
  /** Позиции с предложением и ценой. Только они входят в сумму. */
  pricedCount: number
  pendingCount: number
  notFoundCount: number
  /** Сумма по оцененным позициям, считается из строк, а не берется готовой. */
  sumKopecks: number
}

export function isPriced(item: OrderItem): item is OrderItem & {
  supplierName: string
  unitPriceKopecks: number
  lineTotalKopecks: number
} {
  return item.status === 'matched' && item.lineTotalKopecks !== null && item.unitPriceKopecks !== null
}

export function calcTotals(order: Order): Totals {
  const priced = order.items.filter(isPriced)
  return {
    totalCount: order.items.length,
    pricedCount: priced.length,
    pendingCount: order.items.filter((i) => i.status === 'pending').length,
    notFoundCount: order.items.filter((i) => i.status === 'not_found').length,
    sumKopecks: priced.reduce((sum, i) => sum + i.lineTotalKopecks, 0),
  }
}

/**
 * Сверка данных: цена × количество должна давать сумму строки,
 * а сумма строк должна совпадать с итогом заявки. Возвращает список расхождений.
 */
export function findDataIssues(order: Order): string[] {
  const issues: string[] = []
  for (const item of order.items) {
    if (!isPriced(item)) continue
    if (item.unitPriceKopecks * item.quantity !== item.lineTotalKopecks) {
      issues.push(`Позиция ${item.id}: цена × количество не равна сумме строки`)
    }
  }
  const { sumKopecks } = calcTotals(order)
  if (sumKopecks !== order.totalKopecks) {
    issues.push('Сумма строк не совпадает с итогом заявки')
  }
  return issues
}
