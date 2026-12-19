import { formatMoney, plural } from './money'
import { STAGES, stageIndex } from './stages'
import { calcTotals, isPriced } from './totals'
import type { OrderItem, OrderState, Stage } from './types'

/**
 * Здесь собрано все, что покупатель читает про заявку: статус, оплата, итог, счет
 * и что от него нужно. Компоненты только выводят результат buildStatusView().
 */

export type Tone = 'neutral' | 'attention' | 'success'

export interface StatusView {
  title: string
  text: string
  /** Номер текущего шага в STAGES. У отгруженного заказа пройдены все шаги. */
  currentStep: number
  allDone: boolean
  /** Подпись под текущим шагом, когда он чего-то ждет. */
  stepNote: string | null
  action: {
    required: boolean
    title: string
    text: string
    /** confirm: кнопки ответа на предложение, invoice: кнопка счета. */
    cta: 'confirm' | 'invoice' | null
    /** Оговорка про то, что это прототип. */
    demoNote: string | null
  }
  payment: { label: string; hint: string; tone: Tone }
  total: {
    /** null, пока ни одна позиция не оценена. */
    amount: string | null
    label: string
    scope: string
    hint: string | null
    preliminary: boolean
  }
  invoice: { label: string; notes: string[] } | null
  /** Тексты окна подтверждения заказа. */
  confirm: { summary: string; excluded: string | null }
  /** Как показать строку без предложения на этом этапе. */
  pendingRow: { badge: string; text: string; price: string; sum: string; shipping: string; tone: Tone }
  /** Общая подпись под таблицей позиций. */
  itemsNote: string | null
}

const positions = (n: number) => `${n} ${plural(n, ['позиция', 'позиции', 'позиций'])}`

/** «Позиция №10 в заказ не входит, ее подбираем отдельно.» с учетом числа. */
function separateNote(pending: OrderItem[]): string | null {
  if (pending.length === 0) return null
  const ids = pending.map((i) => `№${i.id}`).join(', ')
  return pending.length === 1
    ? `Позиция ${ids} в заказ не входит, ее подбираем отдельно.`
    : `Позиции ${ids} в заказ не входят, их подбираем отдельно.`
}

export function buildStatusView({ stage, order }: OrderState): StatusView {
  const t = calcTotals(order)
  const sum = formatMoney(t.sumKopecks)
  const paid = order.paymentStatus === 'paid'
  const pending = order.items.filter((i) => !isPriced(i))
  const separate = separateNote(pending)
  const step = stageIndex(stage)
  const name = STAGES[step].name

  const invoice = order.invoice
    ? {
        label: stage === 'matching' ? 'Скачать предварительный счет' : 'Скачать счет',
        notes: [
          `PDF · счет ${order.invoice.number} на ${positions(t.pricedCount)} · учебный, не для оплаты`,
          ...(stage === 'matching' ? ['Если подберем оставшееся, выставим обновленный счет.'] : []),
          ...(paid ? ['Счет выставлен до оплаты, поэтому в нем указано «не оплачено».'] : []),
        ],
      }
    : null

  const total: StatusView['total'] =
    t.pricedCount === 0
      ? { amount: null, label: 'Сумма заказа', scope: 'Появится, когда подберем товары', hint: null, preliminary: false }
      : stage === 'matching'
        ? {
            amount: sum,
            label: 'Предварительный итог',
            scope: `по ${t.pricedCount} из ${t.totalCount} позиций`,
            hint: `Еще в подборе: ${positions(t.pendingCount)}. В сумму ${t.pendingCount === 1 ? 'она пока не входит' : 'они пока не входят'}. Когда найдем товар, итог вырастет, и мы обновим счет.`,
            preliminary: true,
          }
        : {
            amount: sum,
            label: stage === 'confirmed' ? 'К оплате' : paid ? 'Сумма заказа' : 'Сумма предложения',
            scope: positions(t.pricedCount),
            hint: separate,
            preliminary: false,
          }

  const nothingNeeded = (text: string): StatusView['action'] => ({
    required: false,
    title: 'От вас сейчас ничего не нужно',
    text,
    cta: null,
    demoNote: null,
  })

  const afterOffer = {
    badge: 'Подбираем отдельно',
    text: 'В этот заказ не входит. Если найдем товар, пришлем отдельное предложение и счет.',
    price: 'Нет предложения',
    sum: 'В заказ не входит',
    shipping: 'Срок неизвестен',
    tone: 'neutral' as Tone,
  }

  const common = {
    currentStep: step,
    allDone: false,
    stepNote: null,
    total,
    invoice,
    confirm: { summary: `Вы подтверждаете заказ: ${positions(t.pricedCount)} на ${sum}.`, excluded: separate },
    pendingRow: afterOffer,
    itemsNote: null,
  }

  switch (stage) {
    case 'received':
      return {
        ...common,
        title: name,
        text: `Мы получили заявку: ${positions(t.totalCount)}. Менеджер подберет товары у поставщиков и подготовит предложение с ценами и сроками.`,
        action: nothingNeeded(
          `Предложения будут появляться на этой странице по мере подбора. О готовом предложении напишем на ${order.payer.email}.`,
        ),
        payment: {
          label: 'Счет еще не выставлен',
          hint: 'Оплата понадобится позже, после подбора и вашего подтверждения.',
          tone: 'neutral',
        },
        pendingRow: {
          badge: 'Ждет подбора',
          text: 'Подбор по этой позиции еще не начался.',
          price: '—',
          sum: '—',
          shipping: '—',
          tone: 'neutral',
        },
        itemsNote: 'Цены, суммы и сроки отгрузки появятся здесь, когда менеджер подберет товары.',
      }
    case 'matching':
      return {
        ...common,
        title: `${name}: готово ${t.pricedCount} из ${t.totalCount}`,
        text: `По ${t.pricedCount} позициям уже есть предложение с ценой и сроком отгрузки. Еще в подборе: ${positions(t.pendingCount)}.`,
        action: nothingNeeded(
          'Можно посмотреть подобранные товары и скачать предварительный счет. Оплачивать его пока не нужно: после окончания подбора сумма может измениться.',
        ),
        payment: {
          label: 'Оплата пока не требуется',
          hint: 'Сначала закончим подбор и дождемся вашего подтверждения.',
          tone: 'neutral',
        },
        pendingRow: {
          badge: 'Подбираем',
          text: 'Ищем товар у поставщиков. Цена и срок появятся, когда найдем.',
          price: 'Появится после подбора',
          sum: 'В итог не входит',
          shipping: 'Срок пока неизвестен',
          tone: 'attention',
        },
        itemsNote: total.hint,
      }
    case 'offer_ready':
      return {
        ...common,
        title: name,
        text: `Мы подготовили предложение: ${positions(t.pricedCount)} на ${sum}.${separate ? ` ${separate}` : ''}`,
        stepNote: 'Ждем вашего решения',
        action: {
          required: true,
          title: 'Проверьте предложение и ответьте на него',
          text: 'Посмотрите товары, цены и сроки отгрузки. Товар поставщика может отличаться от того, что было в заявке, поэтому заказ начинаем собирать только после вашего подтверждения.',
          cta: 'confirm',
          demoNote: null,
        },
        payment: {
          label: 'Оплата пока не требуется',
          hint: 'Оплатить счет можно будет после подтверждения заказа.',
          tone: 'neutral',
        },
        itemsNote: separate,
      }
    case 'confirmed':
      return {
        ...common,
        title: name,
        text: `Вы подтвердили заказ: ${positions(t.pricedCount)} на ${sum}. Комплектацию начнем, как только поступит оплата.`,
        stepNote: 'Ждем оплату',
        action: {
          required: true,
          title: 'Оплатите счет',
          text: `Счет ${order.invoice?.number ?? ''} на ${sum}. Сроки отгрузки отсчитываются со дня оплаты. Поступление денег мы отметим здесь сами, сообщать об оплате не нужно.`,
          cta: 'invoice',
          demoNote: 'Это прототип: счет учебный, банковских реквизитов в нем нет, платить по нему не нужно.',
        },
        payment: { label: 'Ожидает оплаты', hint: `${sum} по счету ${order.invoice?.number ?? ''}.`, tone: 'attention' },
        itemsNote: separate,
      }
    case 'assembling':
      return {
        ...common,
        title: name,
        text: 'Оплата получена. Собираем товары, срок отгрузки каждой позиции указан в списке ниже.',
        action: nothingNeeded(`Когда заказ будет отгружен, напишем на ${order.payer.email}.`),
        payment: {
          label: 'Оплачено',
          hint: `Получили ${sum}. Оплату отмечает компания, когда деньги приходят на счет.`,
          tone: 'success',
        },
        itemsNote: separate,
      }
    case 'shipped':
      return {
        ...common,
        allDone: true,
        title: name,
        text: `Отгружено: ${positions(t.pricedCount)}.`,
        action: nothingNeeded('Счет остается на этой странице, его можно скачать в любой момент.'),
        payment: {
          label: 'Оплачено',
          hint: `Получили ${sum}. Оплату отмечает компания, когда деньги приходят на счет.`,
          tone: 'success',
        },
        itemsNote: separate,
      }
  }
}

/** Что показать в колонке «Отгрузка» для строки с предложением. */
export function shippingLabel(item: OrderItem, stage: Stage): string | null {
  if (!isPriced(item)) return null
  if (stage === 'shipped') return 'Отгружено'
  return item.shippingEta
}
