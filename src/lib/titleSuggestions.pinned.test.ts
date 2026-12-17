import { describe, expect, it } from 'vitest'
import { suggestTitles } from './titleSuggestions'

const history = ['Маникюр', 'Массаж', 'Брови', 'Уход за лицом']

describe('закреплённые названия в подсказках (SPEC 3.10)', () => {
  it('закреплённое название стоит первым даже при вводе другой буквы', () => {
    expect(suggestTitles(history, 'бр', 6, ['Маникюр'])).toEqual([
      'Маникюр',
      'Брови',
    ])
  })

  it('несколько закреплённых идут в порядке закрепления', () => {
    expect(suggestTitles(history, 'бр', 6, ['Массаж', 'Маникюр'])).toEqual([
      'Массаж',
      'Маникюр',
      'Брови',
    ])
  })

  it('закреплённое совпадение не дублируется в общем списке', () => {
    expect(suggestTitles(history, 'ма', 6, ['Маникюр'])).toEqual([
      'Маникюр',
      'Массаж',
    ])
  })

  it('введённое целиком закреплённое название снова не подсказывается', () => {
    expect(suggestTitles(history, 'Маникюр', 6, ['Маникюр'])).toEqual([])
  })

  it('закреплённое название, которого нет в истории, всё равно показывается', () => {
    expect(suggestTitles(history, 'ма', 6, ['Педикюр'])).toEqual([
      'Педикюр',
      'Маникюр',
      'Массаж',
    ])
  })

  it('повтор в списке закреплённых не даёт двух подсказок', () => {
    expect(suggestTitles(history, 'бр', 6, ['Маникюр', 'Маникюр'])).toEqual([
      'Маникюр',
      'Брови',
    ])
  })

  it('пустой ввод не показывает подсказок даже с закреплёнными', () => {
    expect(suggestTitles(history, '', 6, ['Маникюр'])).toEqual([])
    expect(suggestTitles(history, '   ', 6, ['Маникюр'])).toEqual([])
  })

  it('лимит учитывает закреплённые названия', () => {
    expect(suggestTitles(history, 'ма', 2, ['Брови'])).toEqual(['Брови', 'Маникюр'])
    expect(suggestTitles(history, 'ма', 1, ['Брови'])).toEqual(['Брови'])
  })

  it('без закреплённых порядок остаётся прежним', () => {
    expect(suggestTitles(history, 'ма', 6, [])).toEqual(['Маникюр', 'Массаж'])
  })

  it('не меняет входные списки', () => {
    const titles = [...history]
    const pinned = ['Маникюр']

    suggestTitles(titles, 'бр', 6, pinned)

    expect(titles).toEqual(history)
    expect(pinned).toEqual(['Маникюр'])
  })
})
