import { formatMoney, plural } from './money'
import { calcTotals } from './totals'
import type { OrderItem, OrderState, Stage } from './types'

/**
 * Здесь собрано все, что покупатель читает про статус заявки.
 * Компоненты только рисуют результат describe(), своих формулировок у них нет.
 */

/** Шаги, которые видит покупатель. Оплаты среди них нет: она показана отдельно. */
export const STEPS = [
  'Заявка принята',
  'Подбор товаров',
  'Ваше подтверждение',
  'Комплектация',
  'Отгрузка',
] as const

/** Какой шаг сейчас активен. У отгруженного заказа все шаги пройдены. */
const CURRENT_STEP: Record<Stage, number> = {
  received: 0,
  matching: 1,
  offer_ready: 2,
  confirmed: 3,
  assembling: 3,
  shipped: STEPS.length,
}

export type Tone = 'neutral' | 'info' | 'attention' | 'success'

export interface StatusView {
  title: string
  text: string
  currentStep: number
  /** Подпись под активным шагом, если он стоит на паузе. */
  stepNote: string | null
  action: {
    required: boolean
    title: string
    text: string
    /** confirm: кнопка подтверждения заказа, invoice: кнопка счета. */
    cta: 'confirm' | 'invoice' | null
  }
  /** Тексты окна подтверждения заказа. */
  confirm: { summary: string; excluded: string | null }
  payment: { label: string; hint: string; tone: Tone }
  total: {
    /** null, пока ни одна позиция не оценена. */
    amount: string | null
    label: string
    scope: string
    hint: string | null
    preliminary: boolean
  }
  invoice: { label: string; caption: string } | null
}

const positions = (n: number) => `${n} ${plural(n, ['позиция', 'позиции', 'позиций'])}`

export function describe({ stage, order }: OrderState): StatusView {
  const t = calcTotals(order)
  const sum = formatMoney(t.sumKopecks)
  const paid = order.paymentStatus === 'paid'
  const afterMatching = stage !== 'received' && stage !== 'matching'
  const notFoundNote =
    t.notFoundCount > 0
      ? ` Не нашли у поставщиков: ${positions(t.notFoundCount)}, в заказ и в сумму ${t.notFoundCount === 1 ? 'она не вошла' : 'они не вошли'}.`
      : ''

  const notFoundIds = order.items.filter((i) => i.status === 'not_found').map((i) => `№${i.id}`)
  const excluded =
    notFoundIds.length === 0
      ? null
      : notFoundIds.length === 1
        ? `Позиция ${notFoundIds[0]} в заказ не входит: подходящего товара у поставщиков не нашлось.`
        : `Позиции ${notFoundIds.join(', ')} в заказ не входят: подходящих товаров у поставщиков не нашлось.`
  const confirm = {
    summary: `Вы подтверждаете заказ: ${positions(t.pricedCount)} на ${sum}.`,
    excluded,
  }

  const invoice = order.invoice
    ? {
        label: afterMatching ? 'Скачать счет' : 'Скачать предварительный счет',
        caption: `PDF · счет ${order.invoice.number} по ${t.pricedCount} подобранным позициям · учебный, не для оплаты`,
      }
    : null

  const total: StatusView['total'] =
    t.pricedCount === 0
      ? {
          amount: null,
          label: 'Сумма заказа',
          scope: 'Появится, когда подберем товары',
          hint: null,
          preliminary: false,
        }
      : t.pendingCount > 0
        ? {
            amount: sum,
            label: 'Предварительный итог',
            scope: `по ${t.pricedCount} из ${t.totalCount} позиций`,
            hint: `Еще в подборе: ${positions(t.pendingCount)}. В сумму ${t.pendingCount === 1 ? 'она пока не входит' : 'они пока не входят'}. Когда найдем товар, итог вырастет, и мы обновим счет.`,
            preliminary: true,
          }
        : {
            amount: sum,
            label: stage === 'confirmed' ? 'Итого к оплате' : paid ? 'Сумма заказа' : 'Итого по предложению',
            scope: positions(t.pricedCount),
            hint:
              t.notFoundCount === 1
                ? 'Без одной позиции, которую не удалось подобрать.'
                : t.notFoundCount > 1
                  ? `Без позиций, которые не удалось подобрать: ${t.notFoundCount}.`
                  : null,
            preliminary: false,
          }

  const nothingNeeded = (text: string): StatusView['action'] => ({
    required: false,
    title: 'От вас сейчас ничего не нужно',
    text,
    cta: null,
  })

  switch (stage) {
    case 'received':
      return {
        title: 'Заявка принята',
        text: `Мы получили заявку: ${positions(t.totalCount)}. Менеджер подберет товары у поставщиков и подготовит предложение с ценами и сроками.`,
        currentStep: CURRENT_STEP[stage],
        stepNote: null,
        action: nothingNeeded(
          `Предложения будут появляться на этой странице по мере подбора. О готовом предложении напишем на ${order.payer.email}.`,
        ),
        payment: { label: 'Счет еще не выставлен', hint: 'Оплата понадобится позже, после подбора и вашего подтверждения.', tone: 'neutral' },
        total,
        invoice,
        confirm,
      }
    case 'matching':
      return {
        title: `Подбираем товары: готово ${t.pricedCount} из ${t.totalCount}`,
        text: `По ${t.pricedCount} позициям уже есть предложение с ценой и сроком отгрузки. Еще в подборе: ${positions(t.pendingCount)}.`,
        currentStep: CURRENT_STEP[stage],
        stepNote: null,
        action: nothingNeeded(
          'Можно посмотреть подобранные товары и скачать предварительный счет. Оплачивать его пока не нужно: после окончания подбора сумма может измениться.',
        ),
        payment: {
          label: 'Оплата пока не требуется',
          hint: 'Сначала закончим подбор и дождемся вашего подтверждения.',
          tone: 'neutral',
        },
        total,
        invoice,
        confirm,
      }
    case 'offer_ready':
      return {
        title: 'Предложение готово',
        text: `Подбор завершен. Подобрано: ${positions(t.pricedCount)}.${notFoundNote}`,
        currentStep: CURRENT_STEP[stage],
        stepNote: 'Ждем вашего решения',
        action: {
          required: true,
          title: 'Проверьте предложение и подтвердите заказ',
          text: `Посмотрите товары, цены и сроки отгрузки. Если все подходит, подтвердите заказ: ${positions(t.pricedCount)} на ${sum}.${excluded ? ` ${excluded}` : ''} После подтверждения счет можно оплачивать.`,
          cta: 'confirm',
        },
        payment: {
          label: 'Оплата пока не требуется',
          hint: 'Оплатить счет можно будет после подтверждения заказа.',
          tone: 'neutral',
        },
        total,
        invoice,
        confirm,
      }
    case 'confirmed':
      return {
        title: 'Заказ подтвержден',
        text: `Вы подтвердили заказ: ${positions(t.pricedCount)} на ${sum}. Начнем комплектацию, как только поступит оплата.`,
        currentStep: CURRENT_STEP[stage],
        stepNote: 'Начнется после оплаты',
        action: {
          required: true,
          title: 'Оплатите счет',
          text: `Счет ${order.invoice?.number ?? ''} на ${sum}. Сроки отгрузки отсчитываются со дня оплаты. Поступление денег мы отметим здесь сами, сообщать об оплате не нужно.`,
          cta: 'invoice',
        },
        payment: { label: 'Ожидает оплаты', hint: `К оплате ${sum} по счету.`, tone: 'attention' },
        total,
        invoice,
        confirm,
      }
    case 'assembling':
      return {
        title: 'Комплектуем заказ',
        text: 'Оплата получена. Собираем товары, срок отгрузки каждой позиции указан в списке ниже.',
        currentStep: CURRENT_STEP[stage],
        stepNote: null,
        action: nothingNeeded(`Когда заказ будет отгружен, напишем на ${order.payer.email}.`),
        payment: { label: 'Оплачено', hint: `Получили ${sum}. Оплату отмечает компания, когда деньги приходят на счет.`, tone: 'success' },
        total,
        invoice,
        confirm,
      }
    case 'shipped':
      return {
        title: 'Заказ отгружен',
        text: `Отгружено: ${positions(t.pricedCount)}.${notFoundNote}`,
        currentStep: CURRENT_STEP[stage],
        stepNote: null,
        action: nothingNeeded('Счет остается на этой странице, его можно скачать в любой момент.'),
        payment: { label: 'Оплачено', hint: `Получили ${sum}. Оплату отмечает компания, когда деньги приходят на счет.`, tone: 'success' },
        total,
        invoice,
        confirm,
      }
  }
}

/** Что показать в колонке «Отгрузка» для строки. */
export function shippingLabel(item: OrderItem, stage: Stage): string | null {
  if (item.status !== 'matched') return null
  if (stage === 'shipped') return 'Отгружено'
  return item.shippingEta
}
