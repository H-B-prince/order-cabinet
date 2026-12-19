import type { Order } from '../domain/types'

/**
 * Единственное место, где приложение получает данные.
 * Сейчас это статический JSON из public/data, в настоящем кабинете
 * здесь был бы запрос к API (GET /api/orders/:number), остальной код не изменится.
 */
export async function loadOrder(): Promise<Order> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/order.json`)
  if (!response.ok) {
    throw new Error(`Не удалось загрузить заявку (код ${response.status})`)
  }
  return (await response.json()) as Order
}

/** Адрес PDF-счета. Файл лежит в public/ и публикуется вместе с приложением. */
export function invoiceUrl(filename: string): string {
  return `${import.meta.env.BASE_URL}${filename}`
}
