import { describe, expect, it } from 'vitest'
import orderJson from '../../public/data/order.json'
import { formatMoney, plural } from './money'
import { buildScenario, parseStage } from './scenarios'
import { STAGES } from './stages'
import { buildStatusView } from './status'
import { calcTotals, findDataIssues, isPriced } from './totals'
import type { Order } from './types'

const base = orderJson as unknown as Order
const view = (stage: Parameters<typeof buildScenario>[0]) => buildStatusView(buildScenario(stage, base))

describe('учебные данные', () => {
  it('сумма строк равна итогу 131 786 ₽', () => {
    expect(calcTotals(base).sumKopecks).toBe(13178600)
    expect(findDataIssues(base)).toEqual([])
  })

  it('9 позиций оценены, одна ждет подбора', () => {
    const t = calcTotals(base)
    expect([t.totalCount, t.pricedCount, t.pendingCount]).toEqual([10, 9, 1])
  })
})

describe('сверка данных', () => {
  const broken = (patch: object): Order => ({
    ...base,
    items: base.items.map((item) => (item.id === 1 ? { ...item, ...patch } : item)),
  })

  it('подобранная позиция без цены считается ошибкой и не попадает в сумму молча', () => {
    const order = broken({ unitPriceKopecks: null })
    expect(isPriced(order.items[0])).toBe(false)
    expect(findDataIssues(order)).toContain('Позиция 1: товар подобран, но нет названия, цены или суммы')
  })

  it('подобранная позиция без названия товара не считается оцененной', () => {
    expect(isPriced(broken({ supplierName: null }).items[0])).toBe(false)
  })

  it('замечает, что цена на количество не дает сумму строки', () => {
    expect(findDataIssues(broken({ lineTotalKopecks: 1 }))).toContain(
      'Позиция 1: цена × количество не равна сумме строки',
    )
  })

  it('замечает, что итог заявки не равен сумме строк', () => {
    expect(findDataIssues({ ...base, totalKopecks: 100 })).toEqual(['Сумма строк не совпадает с итогом заявки'])
  })
})

describe('деньги и склонения', () => {
  it('форматирует копейки в рубли', () => {
    expect(formatMoney(13178600)).toBe('131\u00A0786\u00A0₽')
    expect(formatMoney(90550)).toBe('905,50\u00A0₽')
  })

  it('склоняет слова', () => {
    const forms: [string, string, string] = ['позиция', 'позиции', 'позиций']
    expect([1, 3, 9, 11, 21].map((n) => plural(n, forms))).toEqual([
      'позиция', 'позиции', 'позиций', 'позиций', 'позиция',
    ])
  })
})

describe('состояния заявки', () => {
  it('неизвестное состояние в адресе заменяется учебным', () => {
    expect(parseStage('nope')).toBe('matching')
    expect(parseStage('')).toBe('matching')
    expect(parseStage('shipped')).toBe('shipped')
  })

  it('пока идет подбор, итог предварительный и действий не требуется', () => {
    const v = view('matching')
    expect(v.total.preliminary).toBe(true)
    expect(v.total.amount).toBe('131\u00A0786\u00A0₽')
    expect(v.action.required).toBe(false)
  })

  it('в принятой заявке нет ни суммы, ни счета, ни цен в строках', () => {
    const state = buildScenario('received', base)
    const v = buildStatusView(state)
    expect(v.total.amount).toBeNull()
    expect(v.invoice).toBeNull()
    expect(state.order.items.some(isPriced)).toBe(false)
  })

  it('действие покупателя нужно только на подтверждении и на оплате', () => {
    const required = STAGES.filter((s) => view(s.id).action.required).map((s) => s.id)
    expect(required).toEqual(['offer_ready', 'confirmed'])
  })

  it('товары и сумма после подбора не меняются: те же строки и 131 786 ₽, что в учебных данных', () => {
    for (const stage of ['offer_ready', 'confirmed', 'assembling', 'shipped'] as const) {
      const state = buildScenario(stage, base)
      expect(state.order.items).toEqual(base.items)
      expect(calcTotals(state.order).sumKopecks).toBe(13178600)
      expect(buildStatusView(state).total.preliminary).toBe(false)
    }
  })

  it('оплачено только на комплектации и после отгрузки', () => {
    const paid = STAGES.filter((s) => buildScenario(s.id, base).order.paymentStatus === 'paid').map((s) => s.id)
    expect(paid).toEqual(['assembling', 'shipped'])
  })

  it('заголовок статуса начинается с названия этапа из общего списка', () => {
    for (const s of STAGES) expect(view(s.id).title.startsWith(s.name)).toBe(true)
  })

  it('про неподобранную позицию на этапе подбора и после него сказано одно и то же', () => {
    // На подборе не обещаем «обновим счет»: после предложения позицию ищем отдельно.
    expect(view('matching').total.hint).toContain('продолжим искать отдельно')
    expect(view('matching').total.hint).not.toContain('обновим счет')
    expect(view('offer_ready').text).toContain('ищем ее отдельно')
    expect(view('shipped').text).toContain('продолжаем подбирать отдельно')
  })

  it('у пройденного подбора в шкале есть подпись, пока позицию ищем отдельно', () => {
    expect(view('matching').matchingNote).toBeNull()
    expect(view('offer_ready').matchingNote).toBe('9 из 10, 1 ищем отдельно')
    expect(view('shipped').matchingNote).toBe('9 из 10, 1 ищем отдельно')
  })

  it('учебные данные от переключения состояний не меняются', () => {
    const before = JSON.stringify(base)
    STAGES.forEach((s) => buildScenario(s.id, base))
    expect(JSON.stringify(base)).toBe(before)
  })
})
