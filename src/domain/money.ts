const whole = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
const withKopecks = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** 13178600 -> «131 786 ₽», 90550 -> «905,50 ₽». Копейки показываем, только если они есть, и всегда двумя знаками. */
export function formatMoney(kopecks: number): string {
  const format = kopecks % 100 === 0 ? whole : withKopecks
  return `${format.format(kopecks / 100)}\u00A0₽`
}

/** Русское склонение: plural(9, ['позиция', 'позиции', 'позиций']). */
export function plural(n: number, forms: [string, string, string]): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}
