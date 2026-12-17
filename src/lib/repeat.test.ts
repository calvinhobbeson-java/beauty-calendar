import { describe, expect, it } from 'vitest'
import { validateRepeat } from './repeat'

describe('проверка повтора (SPEC 3.11)', () => {
  it('принимает корректный повтор каждые 3 недели', () => {
    expect(
      validateRepeat(
        { every: 3, unit: 'weeks', until: '2027-03-31' },
        '2026-12-15',
      ),
    ).toBeNull()
  })

  it('принимает повтор каждые N дней', () => {
    expect(
      validateRepeat(
        { every: 10, unit: 'days', until: '2027-01-15' },
        '2026-12-15',
      ),
    ).toBeNull()
  })

  it('принимает дату окончания в день первой записи', () => {
    expect(
      validateRepeat(
        { every: 1, unit: 'days', until: '2026-12-15' },
        '2026-12-15',
      ),
    ).toBeNull()
  })

  it('отклоняет нулевой, отрицательный и дробный шаг', () => {
    for (const every of [0, -1, 1.5, Number.NaN]) {
      const error = validateRepeat(
        { every, unit: 'days', until: '2026-12-20' },
        '2026-12-15',
      )
      expect(error).toMatch(/шаг/i)
    }
  })

  it('отклоняет пустую или несуществующую дату окончания', () => {
    for (const until of ['', '2026-02-30', '15.01.2027']) {
      const error = validateRepeat(
        { every: 2, unit: 'weeks', until },
        '2026-12-15',
      )
      expect(error).toMatch(/дата окончания|окончания/i)
    }
  })

  it('отклоняет дату окончания раньше первой даты', () => {
    const error = validateRepeat(
      { every: 2, unit: 'weeks', until: '2026-12-14' },
      '2026-12-15',
    )
    expect(error).toMatch(/раньше/i)
  })

  it('отклоняет неизвестную единицу повтора', () => {
    const error = validateRepeat(
      { every: 2, unit: 'months' as never, until: '2027-01-01' },
      '2026-12-15',
    )
    expect(error).toBeTruthy()
  })
})
