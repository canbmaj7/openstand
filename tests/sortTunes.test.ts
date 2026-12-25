import { describe, expect, test } from 'vitest'
import { chartFromMeasures } from '../src/music/chart'
import type { Tune } from '../src/music/songs'
import { matchRank, parseTuneSort, sortTunes, tuneMatchesQuery, tuneNearlyMatches } from '../src/music/sortTunes'

function makeTune(
  id: string,
  title: string,
  opts: { composer?: string; style?: string; sourceStyle?: string; key?: number; minor?: boolean } = {},
): Tune {
  return {
    id,
    chart: chartFromMeasures(
      {
        title,
        composer: opts.composer,
        style: opts.style ?? 'medium-swing',
        sourceStyle: opts.sourceStyle,
        key: opts.key ?? 0,
        minor: opts.minor,
        bpm: 120,
      },
      [['C^7']],
    ),
    source: 'own',
    addedAt: 0,
  }
}

const styleOf = (t: Tune) => t.chart.sourceStyle ?? t.chart.style

describe('parseTuneSort', () => {
  test('accepts valid sort keys and falls back to title for unknown values', () => {
    expect(parseTuneSort('title')).toBe('title')
    expect(parseTuneSort('composer')).toBe('composer')
    expect(parseTuneSort('style')).toBe('style')
    expect(parseTuneSort('key')).toBe('key')
    expect(parseTuneSort('tempo')).toBe('tempo')

    expect(parseTuneSort(null)).toBe('title')
    expect(parseTuneSort(undefined)).toBe('title')
    expect(parseTuneSort('')).toBe('title')
    expect(parseTuneSort('bpm')).toBe('title')
    expect(parseTuneSort(42)).toBe('title')
  })
})

describe('sortTunes', () => {
  test('returns a new array without mutating the input', () => {
    const input = [makeTune('b', 'Beta'), makeTune('a', 'Alpha')]
    const snapshot = [...input]
    const sorted = sortTunes(input, 'title', styleOf)

    expect(sorted).not.toBe(input)
    expect(sorted.map((t) => t.id)).toEqual(['a', 'b'])
    expect(input).toEqual(snapshot)
  })

  test('title sort uses base sensitivity, numeric order, and keeps leading articles', () => {
    const tunes = [
      makeTune('t10', 'Tune 10'),
      makeTune('the', 'The Days'),
      makeTune('t2', 'tune 2'),
      makeTune('a', 'A Night'),
      makeTune('all', 'All Blues'),
    ]

    expect(sortTunes(tunes, 'title', styleOf).map((t) => t.id)).toEqual(['a', 'all', 'the', 't2', 't10'])
  })

  test('composer sort puts empty composers last and breaks ties by title', () => {
    const tunes = [
      makeTune('none1', 'Zeta'),
      makeTune('evans2', 'Waltz for Debby', { composer: 'Bill Evans' }),
      makeTune('none2', 'Alpha', { composer: '   ' }),
      makeTune('evans1', 'Blue in Green', { composer: 'bill evans' }),
      makeTune('davis', 'So What', { composer: 'Miles Davis' }),
    ]

    expect(sortTunes(tunes, 'composer', styleOf).map((t) => t.id)).toEqual([
      'evans1',
      'evans2',
      'davis',
      'none2',
      'none1',
    ])
  })

  test('style sort uses the resolved style name and breaks ties by title', () => {
    const overrides: Record<string, string> = { a: 'Bossa Nova' }
    const tunes = [
      makeTune('a', 'Zebra', { style: 'pop-rock' }),
      makeTune('b', 'Beta', { style: 'medium-swing', sourceStyle: 'Bossa Nova' }),
      makeTune('c', 'Alpha', { style: 'aksak', sourceStyle: 'Aksak' }),
    ]

    expect(sortTunes(tunes, 'style', (t) => overrides[t.id] ?? styleOf(t)).map((t) => t.id)).toEqual(['c', 'b', 'a'])
  })

  test('key sort orders pitch classes C..B with major before minor and breaks ties by title', () => {
    const tunes = [
      makeTune('b-maj', 'B Major', { key: 11 }),
      makeTune('c-min', 'C Minor', { key: 0, minor: true }),
      makeTune('c-maj-z', 'Zed in C', { key: 0 }),
      makeTune('c-maj-a', 'Ace in C', { key: 0 }),
      makeTune('d-min', 'D Minor', { key: 2, minor: true }),
      makeTune('d-maj', 'D Major', { key: 2 }),
    ]

    expect(sortTunes(tunes, 'key', styleOf).map((t) => t.id)).toEqual([
      'c-maj-a',
      'c-maj-z',
      'c-min',
      'd-maj',
      'd-min',
      'b-maj',
    ])
  })
})

describe('tuneMatchesQuery', () => {
  test('matches title, composer, and resolved style name case- and accent-insensitively', () => {
    const bossaTune = makeTune('afro-68', 'Afro 6/8 Minor', {
      composer: 'Antônio Carlos',
      style: 'bossa-nova',
      sourceStyle: 'Bossa Nova',
    })
    const overrideTune = makeTune('overridden', 'Blue Sketch', { style: 'medium-swing' })
    const resolveStyle = (t: Tune) => (t.id === 'overridden' ? 'Aksak' : styleOf(t))

    expect(tuneMatchesQuery(bossaTune, '', resolveStyle)).toBe(true)
    expect(tuneMatchesQuery(bossaTune, 'afro', resolveStyle)).toBe(true)
    expect(tuneMatchesQuery(bossaTune, 'antonio', resolveStyle)).toBe(true)
    expect(tuneMatchesQuery(bossaTune, 'bossa', resolveStyle)).toBe(true)
    expect(tuneMatchesQuery(overrideTune, 'aksak', resolveStyle)).toBe(true)
    expect(tuneMatchesQuery(bossaTune, 'reggae', resolveStyle)).toBe(false)
  })

  test('finds a tune by its lyrics, across bars, from three letters on', () => {
    const base = makeTune('song', 'Porch Song')
    const tune: Tune = {
      ...base,
      chart: {
        ...base.chart,
        bars: [
          { ...base.chart.bars[0], lyrics: 'Sitting on the' },
          { ...base.chart.bars[0], lyrics: 'Pórch  all day' },
          { ...base.chart.bars[0] },
        ],
      },
    }
    expect(tuneMatchesQuery(tune, 'the porch', styleOf)).toBe(true)
    expect(tuneMatchesQuery(tune, 'all day', styleOf)).toBe(true)
    expect(tuneMatchesQuery(tune, 'si', styleOf)).toBe(false)
    expect(tuneMatchesQuery(tune, 'rainy', styleOf)).toBe(false)
  })
})

describe('search by words', () => {
  const tunes = [
    makeTune('a', 'Say Si Si (In Spain They Say)'),
    makeTune('b', 'Spain', { composer: 'Chick Corea' }),
    makeTune('c', 'Girl From Ipanema, The', { composer: 'Antonio-Carlos Jobim', sourceStyle: 'Bossa Nova' }),
    makeTune('d', "Don't Get Around Much Anymore", { composer: 'Duke Ellington' }),
    makeTune('e', 'Wave', { composer: 'Antonio-Carlos Jobim' }),
  ]
  const find = (q: string) => tunes.filter((t) => tuneMatchesQuery(t, q, styleOf)).map((t) => t.id)

  test('in any order, over title, composer and style, without apostrophes', () => {
    expect(find('girl ipanema')).toEqual(['c'])
    expect(find('jobim wave')).toEqual(['e'])
    expect(find('jobim bossa')).toEqual(['c'])
    expect(find('dont get around')).toEqual(['d'])
    expect(find('don’t get')).toEqual(['d'])
    expect(find('ipanema corea')).toEqual([])
    expect(find('?!')).toEqual([])
  })

  test('chords are not taken for the letters of a title', () => {
    expect(tuneMatchesQuery(tunes[3], 'D G A', styleOf)).toBe(true)
    expect(tuneMatchesQuery(tunes[3], 'D G A', styleOf, true)).toBe(false)
  })

  test('the tune itself comes before one that mentions it', () => {
    const rank = (i: number, q: string) => matchRank(tunes[i], q, styleOf)
    expect(rank(1, 'spain')).toBeLessThan(rank(0, 'spain'))
    expect(rank(2, 'the girl from ipanema')).toBeLessThan(4)
    expect(rank(2, 'girl from ipanema')).toBe(0)
  })

  test('one slip of the finger is forgiven', () => {
    const near = (q: string) => tunes.filter((t) => tuneNearlyMatches(t, q, styleOf)).map((t) => t.id)
    expect(near('ipanma')).toEqual(['c'])
    expect(near('gril ipanema')).toEqual(['c'])
    expect(near('elington')).toEqual(['d'])
    expect(near('xyzzy')).toEqual([])
  })
})

describe('other alphabets', () => {
  test('Japanese is found however it is typed', () => {
    const tune = makeTune('1', 'ドミノ・ワルツ')
    for (const query of ['ドミノ', 'どみの', 'ﾄﾞﾐﾉ', 'どみのわるつ', 'ドミノ・ワルツ']) expect(tuneMatchesQuery(tune, query, () => ''), query).toBe(true)
    expect(tuneMatchesQuery(tune, 'トミノ', () => '')).toBe(false)
  })
  test('Korean is found before the last syllable is finished', () => {
    expect(tuneMatchesQuery(makeTune('1', '사랑'), '사라', () => '')).toBe(true)
  })
})
