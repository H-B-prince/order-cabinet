import orderJson from '../../public/data/order.json'
import { describe as suite, expect, it } from 'vitest'
import { formatMoney, plural } from './money'
import { SCENARIOS, findScenario } from './scenarios'
import { describe } from './status'
import { calcTotals, findDataIssues } from './totals'
import type { Order } from './types'

const base = orderJson as unknown as Order

suite('учебные данные', () => {
  it('сумма строк равна итогу 131 786 ₽', () => {
    expect(calcTotals(base).sumKopecks).toBe(13178600)
    expect(findDataIssues(base)).toEqual([])
  })

  it('9 позиций оценены, одна ждет подбора', () => {
    const t = calcTotals(base)
    expect([t.totalCount, t.pricedCount, t.pendingCount]).toEqual([10, 9, 1])
  })
})

suite('деньги и склонения', () => {
  it('форматирует копейки в рубли', () => {
    expect(formatMoney(13178600)).toBe('131\u00A0786\u00A0₽')
    expect(formatMoney(90550)).toBe('905,5\u00A0₽')
  })

  it('склоняет слова', () => {
    const forms: [string, string, string] = ['позиция', 'позиции', 'позиций']
    expect([1, 3, 9, 11, 21].map((n) => plural(n, forms))).toEqual([
      'позиция', 'позиции', 'позиций', 'позиций', 'позиция',
    ])
  })
})

suite('состояния заявки', () => {
  it('неизвестное состояние заменяется учебным', () => {
    expect(findScenario('nope').id).toBe('matching')
  })

  it('пока идет подбор, итог предварительный и действий не требуется', () => {
    const view = describe(findScenario('matching').build(base))
    expect(view.total.preliminary).toBe(true)
    expect(view.total.amount).toBe('131\u00A0786\u00A0₽')
    expect(view.action.required).toBe(false)
  })

  it('в принятой заявке нет ни суммы, ни счета', () => {
    const view = describe(findScenario('received').build(base))
    expect(view.total.amount).toBeNull()
    expect(view.invoice).toBeNull()
  })

  it('действие покупателя нужно только на подтверждении и на оплате', () => {
    const required = SCENARIOS.filter((s) => describe(s.build(base)).action.required).map((s) => s.id)
    expect(required).toEqual(['offer_ready', 'confirmed'])
  })

  it('после подбора сумма не меняется и совпадает со счетом', () => {
    for (const id of ['offer_ready', 'confirmed', 'assembling', 'shipped']) {
      const state = findScenario(id).build(base)
      expect(calcTotals(state.order).sumKopecks).toBe(13178600)
      expect(describe(state).total.preliminary).toBe(false)
    }
  })
})
