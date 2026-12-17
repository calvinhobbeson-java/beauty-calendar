import { describe, expect, it } from 'vitest'
import { seriesDates, type RepeatRule } from './repeat'

const everyThreeWeeks: RepeatRule = {
  every: 3,
  unit: 'weeks',
  until: '2027-03-31',
}

describe('расчёт дат серии (SPEC 3.11)', () => {
  it('каждые 3 недели до 31 марта дают даты по календарю', () => {
    expect(seriesDates('2026-12-15', everyThreeWeeks)).toEqual([
      '2026-12-15',
      '2027-01-05',
      '2027-01-26',
      '2027-02-16',
      '2027-03-09',
      '2027-03-30',
    ])
  })

  it('шаг в днях переходит через границу года', () => {
    expect(
      seriesDates('2026-12-30', { every: 2, unit: 'days', until: '2027-01-05' }),
    ).toEqual(['2026-12-30', '2027-01-01', '2027-01-03', '2027-01-05'])
  })

  it('учитывает високосный февраль', () => {
    expect(
      seriesDates('2024-02-28', { every: 1, unit: 'days', until: '2024-03-02' }),
    ).toEqual(['2024-02-28', '2024-02-29', '2024-03-01', '2024-03-02'])
  })

  it('последняя дата не выходит за дату окончания', () => {
    const dates = seriesDates('2026-12-15', {
      every: 10,
      unit: 'days',
      until: '2027-01-01',
    })

    expect(dates).toEqual(['2026-12-15', '2026-12-25'])
    expect(dates[dates.length - 1] <= '2027-01-01').toBe(true)
  })

  it('окончание в день первой записи даёт одну дату', () => {
    expect(
      seriesDates('2026-12-15', { every: 5, unit: 'weeks', until: '2026-12-15' }),
    ).toEqual(['2026-12-15'])
  })

  it('отклоняет повтор с датой окончания раньше первой', () => {
    expect(() =>
      seriesDates('2026-12-15', { every: 3, unit: 'weeks', until: '2026-12-01' }),
    ).toThrow(/раньше/i)
  })

  it('отклоняет нулевой шаг и пустую дату окончания', () => {
    expect(() =>
      seriesDates('2026-12-15', { every: 0, unit: 'days', until: '2027-01-01' }),
    ).toThrow(/шаг/i)
    expect(() =>
      seriesDates('2026-12-15', { every: 1, unit: 'weeks', until: '' }),
    ).toThrow(/окончания/i)
  })

  it('отклоняет несуществующую первую дату', () => {
    expect(() =>
      seriesDates('2026-02-30', { every: 1, unit: 'days', until: '2026-03-05' }),
    ).toThrow(/первая дата/i)
  })

  it('не меняет переданное правило', () => {
    const rule: RepeatRule = { every: 3, unit: 'weeks', until: '2027-03-31' }
    seriesDates('2026-12-15', rule)

    expect(rule).toEqual({ every: 3, unit: 'weeks', until: '2027-03-31' })
  })
})
