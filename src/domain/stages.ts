import type { Stage } from './types'

/**
 * Этапы обработки по порядку. Название этапа одно на все места:
 * шкала на странице, заголовок статуса, демо-полоса и README.
 */
export const STAGES: { id: Stage; name: string }[] = [
  { id: 'received', name: 'Заявка принята' },
  { id: 'matching', name: 'Подбор товаров' },
  { id: 'offer_ready', name: 'Предложение готово' },
  { id: 'confirmed', name: 'Заказ подтвержден' },
  { id: 'assembling', name: 'Комплектация' },
  { id: 'shipped', name: 'Заказ отгружен' },
]

export const stageIndex = (stage: Stage): number => STAGES.findIndex((s) => s.id === stage)
