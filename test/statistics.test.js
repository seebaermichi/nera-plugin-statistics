import { describe, expect, it } from 'vitest'
import { defaults } from '../src/config.js'
import { countStatistics, valueNames } from '../src/statistics.js'
import { doc, lines } from './helpers.js'

/** A config as `normalizeConfig` returns it. */
const config = (count, display = {}) => ({ count, display: { ...defaults().display, ...display } })

const count = (pages, key, display) => lines(countStatistics(pages, config([key], display))[key])

describe('valueNames', () => {
    it('gives text as it is, also with spaces around it', () => {
        expect(valueNames('Tech')).toEqual(['Tech'])
        expect(valueNames(' Tech ')).toEqual([' Tech '])
    })

    it('gives numbers and booleans as text, 0 and false included', () => {
        expect(valueNames(2024)).toEqual(['2024'])
        expect(valueNames(0)).toEqual(['0'])
        expect(valueNames(true)).toEqual(['true'])
        expect(valueNames(false)).toEqual(['false'])
    })

    it('gives each entry of a list', () => {
        expect(valueNames(['frontend', 'css', 3])).toEqual(['frontend', 'css', '3'])
    })

    it('gives nothing for null, a missing value and empty text, also inside a list', () => {
        expect(valueNames(null)).toEqual([])
        expect(valueNames(undefined)).toEqual([])
        expect(valueNames('')).toEqual([])
        expect(valueNames([null, '', undefined, 'css'])).toEqual(['css'])
        expect(valueNames([])).toEqual([])
    })

    it('gives nothing for a mapping, a list inside a list or a function', () => {
        expect(valueNames({ name: 'Ada', url: 'https://x.test' })).toEqual([])
        expect(valueNames(['frontend', { b: 2 }, ['nested']])).toEqual(['frontend'])
        expect(valueNames(() => 'x')).toEqual([])
    })

    it('gives a date as the text JavaScript writes it', () => {
        // An unquoted `date: 2024-05-01` in frontmatter arrives as a Date.
        const date = new Date('2024-05-01T00:00:00Z')

        expect(valueNames(date)).toEqual([String(date)])
        expect(valueNames(date)[0]).toContain('2024')
    })
})

describe('countStatistics', () => {
    const PAGES = [
        doc({ category: 'Tech', topic: 'JavaScript', tags: 'frontend' }),
        doc({ category: 'Tech', topic: 'Python', tags: 'backend' }),
        doc({ category: 'Design', topic: 'JavaScript', tags: 'frontend' }),
        doc(),
    ]

    it('gives every configured key a list, in the order of the config', () => {
        const statistics = countStatistics(PAGES, config(['topic', 'category', 'tags']))

        expect(Object.keys(statistics)).toEqual(['topic', 'category', 'tags'])
        expect(statistics).toEqual({
            topic: [{ name: 'JavaScript', amount: 2 }, { name: 'Python', amount: 1 }],
            category: [{ name: 'Design', amount: 1 }, { name: 'Tech', amount: 2 }],
            tags: [{ name: 'backend', amount: 1 }, { name: 'frontend', amount: 2 }],
        })
    })

    it('gives a key no page sets an empty list', () => {
        expect(countStatistics(PAGES, config(['author']))).toEqual({ author: [] })
        expect(countStatistics([], config(['category', 'tags']))).toEqual({ category: [], tags: [] })
    })

    it('gives no list without a key to count', () => {
        expect(countStatistics(PAGES, config([]))).toEqual({})
    })

    it('counts each entry of a list value on its own', () => {
        const pages = [doc({ tags: ['frontend', 'css'] }), doc({ tags: ['frontend'] }), doc({ tags: 'css' })]

        expect(count(pages, 'tags')).toEqual(['css 2', 'frontend 2'])
    })

    it('counts a value twice when one page lists it twice', () => {
        expect(count([doc({ tags: ['css', 'css'] })], 'tags')).toEqual(['css 2'])
    })

    it('counts numbers and booleans under their text, 0 and false included', () => {
        expect(count([doc({ year: 2024 }), doc({ year: 2023 }), doc({ year: 2024 })], 'year')).toEqual(['2023 1', '2024 2'])
        expect(count([doc({ featured: true }), doc({ featured: false }), doc({ featured: true })], 'featured')).toEqual([
            'false 1',
            'true 2',
        ])
        expect(count([doc({ revision: 0 }), doc({ revision: 1 })], 'revision')).toEqual(['0 1', '1 1'])
    })

    it('counts a number and the same number as text as one value', () => {
        expect(count([doc({ year: 2024 }), doc({ year: '2024' })], 'year')).toEqual(['2024 2'])
    })

    it('leaves out null, empty text and mappings', () => {
        const pages = [
            doc({ author: null }),
            doc({ author: '' }),
            doc({ author: { name: 'Ada', url: 'https://x.test' } }),
            doc({ author: 'Ada' }),
        ]

        expect(count(pages, 'author')).toEqual(['Ada 1'])
    })

    it('counts values with different case or spaces as different values', () => {
        // The order does not tell `Tech` and `tech` apart: first seen first.
        expect(count([doc({ category: 'tech' }), doc({ category: 'Tech' }), doc({ category: 'tech ' })], 'category')).toEqual([
            'tech 1',
            'Tech 1',
            'tech  1',
        ])
    })

    it('skips a page entry without a meta mapping', () => {
        const pages = [{ content: '<p>x</p>' }, null, { meta: null }, { meta: ['category'] }, doc({ category: 'Tech' })]

        expect(count(pages, 'category')).toEqual(['Tech 1'])
    })

    it('counts only a key the frontmatter sets, never one every object inherits', () => {
        const pages = [doc(), doc({ constructor: 'Ada' })]

        expect(count(pages, 'constructor')).toEqual(['Ada 1'])
        expect(count(pages, 'toString')).toEqual([])
    })

    it('takes __proto__ as a key like any other', () => {
        const page = { meta: JSON.parse('{ "__proto__": "x" }') }
        const statistics = countStatistics([page], config(['__proto__', 'category']))

        expect(Object.keys(statistics)).toEqual(['__proto__', 'category'])
        expect(Object.getPrototypeOf(statistics)).toBe(Object.prototype)
        expect(lines(statistics.__proto__)).toEqual(['x 1'])
    })

    it('does not change the pages', () => {
        const pages = [doc({ tags: ['b', 'a'] })]
        const before = structuredClone(pages)

        countStatistics(pages, config(['tags'], { sort_by: 'count', sort_order: 'desc' }))

        expect(pages).toEqual(before)
    })
})

describe('the order of a list', () => {
    // a ×1, B ×3, c ×2, in an order that is neither by name nor by count.
    const PAGES = ['c', 'B', 'a', 'B', 'c', 'B'].map((category) => doc({ category }))

    it('is by name from A to Z by default, without regard to case', () => {
        expect(count(PAGES, 'category')).toEqual(['a 1', 'B 3', 'c 2'])
    })

    it('is by name from Z to A with sort_order desc', () => {
        expect(count(PAGES, 'category', { sort_order: 'desc' })).toEqual(['c 2', 'B 3', 'a 1'])
    })

    it('is by count, the smallest first, with sort_by count', () => {
        expect(count(PAGES, 'category', { sort_by: 'count' })).toEqual(['a 1', 'c 2', 'B 3'])
    })

    it('is by count, the largest first, with sort_by count and sort_order desc', () => {
        expect(count(PAGES, 'category', { sort_by: 'count', sort_order: 'desc' })).toEqual(['B 3', 'c 2', 'a 1'])
    })

    it('puts digits before letters and non-ASCII letters last, on every machine', () => {
        const pages = ['ä', 'z', 'Z2', '10', '9', 'a'].map((category) => doc({ category }))

        expect(count(pages, 'category')).toEqual(['10 1', '9 1', 'a 1', 'z 1', 'Z2 1', 'ä 1'])
    })

    it('keeps values with the same count in the order they first occur, in both directions', () => {
        const pages = ['m', 'z', 'a', 'z', 'k'].map((category) => doc({ category }))

        expect(count(pages, 'category', { sort_by: 'count' })).toEqual(['m 1', 'a 1', 'k 1', 'z 2'])
        expect(count(pages, 'category', { sort_by: 'count', sort_order: 'desc' })).toEqual(['z 2', 'm 1', 'a 1', 'k 1'])
    })

    it('keeps names that differ only in case in the order they first occur, in both directions', () => {
        const pages = ['tech', 'Tech', 'TECH', 'art'].map((category) => doc({ category }))

        expect(count(pages, 'category')).toEqual(['art 1', 'tech 1', 'Tech 1', 'TECH 1'])
        expect(count(pages, 'category', { sort_order: 'desc' })).toEqual(['tech 1', 'Tech 1', 'TECH 1', 'art 1'])
    })

    it('orders every list the same way', () => {
        const pages = [doc({ category: 'b', tags: ['y', 'x'] }), doc({ category: 'a', tags: 'y' }), doc({ category: 'a' })]
        const statistics = countStatistics(pages, config(['category', 'tags'], { sort_by: 'count', sort_order: 'desc' }))

        expect(lines(statistics.category)).toEqual(['a 2', 'b 1'])
        expect(lines(statistics.tags)).toEqual(['y 2', 'x 1'])
    })
})
