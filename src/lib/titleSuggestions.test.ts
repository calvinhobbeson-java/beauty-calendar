import { describe, expect, it } from 'vitest'
import type { Entry } from '../storage/store'
import { suggestTitles, titleHistory } from './titleSuggestions'

let counter = 0

function entry(title: string, date = '2026-12-15'): Entry {
  counter += 1
  return {
    id: `e${counter}`,
    date,
    title,
    done: false,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  }
}

describe('индекс названий из истории (SPEC 3.10)', () => {
  it('на пустом календаре список пуст', () => {
    expect(titleHistory([])).toEqual([])
  })

  it('каждое название попадает один раз, повторы не дублируют строку', () => {
    const history = titleHistory([entry('Маникюр'), entry('Маникюр'), entry('Брови')])

    expect(history).toEqual(['Маникюр', 'Брови'])
  })

  it('частые названия идут первыми', () => {
    const history = titleHistory([
      entry('Брови'),
      entry('Маникюр'),
      entry('Массаж'),
      entry('Маникюр'),
      entry('Маникюр'),
    ])

    expect(history).toEqual(['Маникюр', 'Брови', 'Массаж'])
  })

  it('при равной частоте порядок по алфавиту', () => {
    const history = titleHistory([entry('Массаж'), entry('Брови'), entry('Педикюр')])

    expect(history).toEqual(['Брови', 'Массаж', 'Педикюр'])
  })

  it('регистр не склеивает разные строки: «Маникюр» и «маникюр» остаются раздельно', () => {
    const history = titleHistory([entry('Маникюр'), entry('маникюр')])

    expect(history).toHaveLength(2)
    expect(history).toContain('Маникюр')
    expect(history).toContain('маникюр')
  })

  it('не меняет исходный список записей', () => {
    const entries = [entry('Маникюр'), entry('Брови')]
    const snapshot = JSON.parse(JSON.stringify(entries))

    titleHistory(entries)

    expect(entries).toEqual(snapshot)
  })
})

describe('подсказки по началу слова (SPEC 3.10)', () => {
  const history = [
    'Маникюр',
    'Массаж',
    'Брови',
    'Уход за лицом',
    'Маникюр с гель-лаком',
  ]

  it('ввод «ма» предлагает названия на «Ма»', () => {
    expect(suggestTitles(history, 'ма')).toEqual([
      'Маникюр',
      'Массаж',
      'Маникюр с гель-лаком',
    ])
  })

  it('регистр не мешает поиску', () => {
    expect(suggestTitles(history, 'МА')).toContain('Маникюр')
    expect(suggestTitles(history, 'Ма')).toContain('Маникюр')
  })

  it('совпадение по началу слова внутри названия', () => {
    expect(suggestTitles(history, 'лиц')).toEqual(['Уход за лицом'])
    expect(suggestTitles(history, 'гель')).toEqual(['Маникюр с гель-лаком'])
  })

  it('не подсказывает то, что уже введено целиком', () => {
    expect(suggestTitles(['Маникюр', 'Брови'], 'Маникюр')).toEqual([])
  })

  it('подсказывает «Маникюр», если введено то же слово в другом регистре', () => {
    expect(suggestTitles(history, 'маникюр')).toEqual([
      'Маникюр',
      'Маникюр с гель-лаком',
    ])
  })

  it('пустой ввод не показывает подсказок', () => {
    expect(suggestTitles(history, '')).toEqual([])
    expect(suggestTitles(history, '   ')).toEqual([])
  })

  it('без совпадений подсказок нет', () => {
    expect(suggestTitles(history, 'щу')).toEqual([])
  })

  it('сохраняет порядок из истории: частые выше', () => {
    expect(suggestTitles(['Маникюр', 'Массаж'], 'ма')).toEqual(['Маникюр', 'Массаж'])
  })

  it('ограничивает число подсказок', () => {
    const many = ['Маникюр', 'Массаж', 'Маска', 'Макияж', 'Малина', 'Мармелад']
    expect(suggestTitles(many, 'ма')).toHaveLength(6)
    expect(suggestTitles(many, 'ма', 2)).toEqual(['Маникюр', 'Массаж'])
  })
})
