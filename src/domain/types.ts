/** Статус строки заявки. matched и pending приходят из учебных данных, not_found добавлен в прототипе. */
export type ItemStatus = 'matched' | 'pending' | 'not_found'

export interface OrderItem {
  id: number
  /** Наименование так, как его написал покупатель в заявке. */
  clientName: string
  /** Товар поставщика. null, пока предложения нет. */
  supplierName: string | null
  supplierSku: string | null
  quantity: number
  unit: string
  /** Деньги храним в копейках целыми числами, чтобы суммы сходились без ошибок округления. */
  unitPriceKopecks: number | null
  lineTotalKopecks: number | null
  shippingEta: string | null
  status: ItemStatus
}

export interface Payer {
  name: string
  inn: string
  kpp: string
  address: string
  email: string
  isFictional: boolean
  note: string
}

export interface Invoice {
  number: string
  filename: string
  url: string
  isTraining: boolean
  note: string
}

export type PaymentStatus = 'unpaid' | 'paid'

/** Заявка в том виде, в каком она лежит в учебном order.json. */
export interface Order {
  number: string
  paymentStatus: PaymentStatus
  processedCount: number
  totalCount: number
  currency: string
  totalKopecks: number
  processingNote?: string
  payer: Payer
  invoice: Invoice | null
  items: OrderItem[]
}

/**
 * Этап обработки заявки. Оплата сюда намеренно не входит:
 * она живет в Order.paymentStatus и показывается отдельно.
 */
export type Stage =
  | 'received'
  | 'matching'
  | 'offer_ready'
  | 'confirmed'
  | 'assembling'
  | 'shipped'

/** То, что в настоящей системе вернул бы API: заявка плюс этап ее обработки. */
export interface OrderState {
  stage: Stage
  order: Order
}
