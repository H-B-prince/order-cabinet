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
  /** Подпись под пройденным шагом «Подбор товаров», если часть позиций ищем отдельно. */
  matchingNote: string | null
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

/** В учебном счете написано: «отдельное начисление НДС не предусмотрено». В order.json поля про НДС нет. */
const VAT_NOTE = 'НДС отдельно не начисляется'

/**
 * Тексты про позиции, которые не вошли в заказ. Каждый стоит на странице в одном месте:
 * short под суммой, why в статусе предложения, shipped в статусе отгрузки, full в окне подтверждения.
 */
function separateNotes(pending: OrderItem[]) {
  if (pending.length === 0) return null
  const ids = pending.map((i) => `№${i.id}`).join(', ')
  const one = pending.length === 1
  return {
    short: one ? `Без позиции ${ids}: ее подбираем отдельно.` : `Без позиций ${ids}: их подбираем отдельно.`,
    why: one
      ? `Позицию ${ids} к этому моменту подобрать не удалось. Чтобы не задерживать остальное, ищем ее отдельно.`
      : `Позиции ${ids} к этому моменту подобрать не удалось. Чтобы не задерживать остальное, ищем их отдельно.`,
    shipped: one
      ? `Позиция ${ids} в заказ не вошла, ее продолжаем подбирать отдельно.`
      : `Позиции ${ids} в заказ не вошли, их продолжаем подбирать отдельно.`,
    full: one
      ? `Позиция ${ids} в заказ не входит, ее подбираем отдельно.`
      : `Позиции ${ids} в заказ не входят, их подбираем отдельно.`,
  }
}

export function buildStatusView({ stage, order }: OrderState): StatusView {
  const t = calcTotals(order)
  const sum = formatMoney(t.sumKopecks)
  const paid = order.paymentStatus === 'paid'
  const pending = order.items.filter((i) => !isPriced(i))
  const separate = separateNotes(pending)
  const step = stageIndex(stage)
  const name = STAGES[step].name

  const invoice = order.invoice
    ? {
        label: stage === 'matching' ? 'Скачать предварительный счет' : 'Скачать счет',
        notes: [
          `PDF · учебный счет ${order.invoice.number} на ${positions(t.pricedCount)}`,
          ...(stage === 'matching'
            ? ['В PDF написано «Итого к оплате», но до отправки предложения это предварительный расчет.']
            : []),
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
            scope: `по ${t.pricedCount} из ${t.totalCount} позиций · ${VAT_NOTE}`,
            hint: `Еще в подборе: ${positions(t.pendingCount)}, в сумму ${t.pendingCount === 1 ? 'она' : 'они'} пока не ${t.pendingCount === 1 ? 'входит' : 'входят'}. Если найдем товар до отправки предложения, он войдет в предложение и итог вырастет. Если нет, отправим предложение на готовые позиции, а ${t.pendingCount === 1 ? 'эту' : 'остальные'} продолжим искать отдельно.`,
            preliminary: true,
          }
        : {
            amount: sum,
            label: stage === 'confirmed' ? 'К оплате' : paid ? 'Сумма заказа' : 'Сумма предложения',
            scope: `${positions(t.pricedCount)} · ${VAT_NOTE}`,
            hint: separate?.short ?? null,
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
    matchingNote:
      separate && step > stageIndex('matching')
        ? `${t.pricedCount} из ${t.totalCount}, ${pending.length} ищем отдельно`
        : null,
    total,
    invoice,
    confirm: { summary: `Вы подтверждаете заказ: ${positions(t.pricedCount)} на ${sum}.`, excluded: separate?.full ?? null },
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
          'Можно посмотреть подобранные товары и скачать предварительный счет. Оплачивать его пока не нужно: до отправки предложения сумма может измениться.',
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
      }
    case 'offer_ready':
      return {
        ...common,
        title: name,
        text: `Мы подготовили предложение: ${positions(t.pricedCount)} на ${sum}.${separate ? ` ${separate.why}` : ''}`,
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
      }
    case 'confirmed':
      return {
        ...common,
        title: name,
        text: `Вы подтвердили заказ на ${positions(t.pricedCount)}. Комплектацию начнем, как только поступит оплата.`,
        stepNote: 'Ждем оплату',
        action: {
          required: true,
          title: 'Оплатите счет',
          text: 'Сроки отгрузки отсчитываются со дня оплаты. Поступление денег мы отметим здесь сами, сообщать об оплате не нужно.',
          cta: 'invoice',
          demoNote: 'В прототипе счет учебный и без банковских реквизитов, поэтому оплатить его нельзя. В настоящем кабинете здесь был бы счет с реквизитами продавца.',
        },
        payment: { label: 'Ожидает оплаты', hint: `По счету ${order.invoice?.number ?? ''}.`, tone: 'attention' },
      }
    case 'assembling':
      return {
        ...common,
        title: name,
        text: 'Оплата получена. Собираем товары, срок отгрузки каждой позиции указан в списке ниже.',
        action: nothingNeeded(`Когда заказ будет отгружен, напишем на ${order.payer.email}.`),
        payment: {
          label: 'Оплачено',
          hint: 'Оплату отмечает компания, когда деньги приходят на счет.',
          tone: 'success',
        },
      }
    case 'shipped':
      return {
        ...common,
        allDone: true,
        title: name,
        text: `Отгружены все ${positions(t.pricedCount)} этого заказа.${separate ? ` ${separate.shipped}` : ''}`,
        action: nothingNeeded(
          'Счет остается на этой странице. Закрывающих документов (УПД) в прототипе нет: в настоящем кабинете они появились бы здесь после отгрузки.',
        ),
        payment: {
          label: 'Оплачено',
          hint: 'Оплату отмечает компания, когда деньги приходят на счет.',
          tone: 'success',
        },
      }
  }
}

/** Что показать в колонке «Отгрузка» для строки с предложением. */
export function shippingLabel(item: OrderItem, stage: Stage): string | null {
  if (!isPriced(item)) return null
  if (stage === 'shipped') return 'Отгружено'
  return item.shippingEta
}
