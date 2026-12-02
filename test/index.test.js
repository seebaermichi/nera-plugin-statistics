import { beforeEach, describe, expect, it } from 'vitest'
import { captureConsole, useSiteCwd } from '@nera-static/test-utils'
import { getAppData } from '../index.js'
import { doc, lines } from './helpers.js'

const PREFIX = '⚠️ plugin-statistics: config/statistics.yaml: '
const NOTHING = `${PREFIX}no count properties configured`

const CONFIG = 'count:\n    - category\n    - tags\n'

const PAGES = [
    doc({ category: 'Tech', tags: ['frontend', 'css'] }),
    doc({ category: 'Design', tags: 'frontend' }),
    doc({ category: 'Tech' }),
]

let warnings

beforeEach(() => {
    warnings = captureConsole('warn')
})

describe('getAppData', () => {
    it('adds app.statistics with a list per configured key', () => {
        useSiteCwd({ 'config/statistics.yaml': CONFIG })

        expect(getAppData({ app: {}, pagesData: PAGES })).toEqual({
            statistics: {
                category: [{ name: 'Design', amount: 1 }, { name: 'Tech', amount: 2 }],
                tags: [{ name: 'css', amount: 1 }, { name: 'frontend', amount: 2 }],
            },
        })
        expect(warnings()).toEqual([])
    })

    it('keeps the other keys of app and does not change what it was given', () => {
        useSiteCwd({ 'config/statistics.yaml': CONFIG })
        const app = { name: 'Site', statistics: 'old', translations: { en: {} } }
        const before = structuredClone(app)
        const result = getAppData({ app, pagesData: PAGES })

        expect(result).toMatchObject({ name: 'Site', translations: { en: {} } })
        expect(lines(result.statistics.category)).toEqual(['Design 1', 'Tech 2'])
        expect(app).toEqual(before)
    })

    it('orders the lists as display says', () => {
        useSiteCwd({ 'config/statistics.yaml': `${CONFIG}display:\n    sort_by: count\n    sort_order: desc\n` })
        const { statistics } = getAppData({ app: {}, pagesData: PAGES })

        expect(lines(statistics.category)).toEqual(['Tech 2', 'Design 1'])
        expect(lines(statistics.tags)).toEqual(['frontend 2', 'css 1'])
    })

    it('reads the config on every call', () => {
        useSiteCwd({ 'config/statistics.yaml': 'count:\n    - category\n' })
        expect(Object.keys(getAppData({ app: {}, pagesData: PAGES }).statistics)).toEqual(['category'])

        useSiteCwd({ 'config/statistics.yaml': 'count:\n    - tags\n' })
        expect(Object.keys(getAppData({ app: {}, pagesData: PAGES }).statistics)).toEqual(['tags'])
    })

    it('reads the config from app.folders.config', () => {
        useSiteCwd({ 'settings/statistics.yaml': 'count:\n    - tags\n', 'config/statistics.yaml': CONFIG })
        const app = { folders: { config: 'settings' } }

        expect(Object.keys(getAppData({ app, pagesData: PAGES }).statistics)).toEqual(['tags'])
        expect(warnings()).toEqual([])
    })

    it('warns once and sets an empty app.statistics without a config file', () => {
        useSiteCwd()

        expect(getAppData({ app: { name: 'Site' }, pagesData: PAGES })).toEqual({ name: 'Site', statistics: {} })
        expect(warnings()).toEqual([NOTHING])
    })

    it('warns and sets an empty app.statistics when count is a single key instead of a list', () => {
        useSiteCwd({ 'config/statistics.yaml': 'count: category\n' })

        expect(getAppData({ app: {}, pagesData: PAGES }).statistics).toEqual({})
        expect(warnings()).toEqual([`${PREFIX}ignoring count, expected a list of frontmatter keys`, NOTHING])
    })

    it('gives every key an empty list when there are no pages', () => {
        useSiteCwd({ 'config/statistics.yaml': CONFIG })
        const empty = { statistics: { category: [], tags: [] } }

        expect(getAppData({ app: {}, pagesData: [] })).toEqual(empty)
        expect(getAppData({ app: {} })).toEqual(empty)
        expect(getAppData({ app: {}, pagesData: null })).toEqual(empty)
        expect(getAppData({ app: {}, pagesData: 'pages' })).toEqual(empty)
    })

    it('works without an app and without an argument', () => {
        useSiteCwd({ 'config/statistics.yaml': CONFIG })

        expect(lines(getAppData({ pagesData: PAGES }).statistics.category)).toEqual(['Design 1', 'Tech 2'])
        expect(getAppData({ app: null, pagesData: [] })).toEqual({ statistics: { category: [], tags: [] } })
        expect(getAppData()).toEqual({ statistics: { category: [], tags: [] } })
    })

    // The fleet's hook signature destructures its argument; core always
    // passes the object. 2.2.2 returned {} here.
    it('throws a TypeError when called with null', () => {
        useSiteCwd({ 'config/statistics.yaml': CONFIG })

        expect(() => getAppData(null)).toThrow(TypeError)
    })

    // 2.2.2 turned every entry into a key with String(): `- true` counted the
    // frontmatter key `true`, `- ""` gave an empty list under ''.
    it('leaves a boolean and an empty text under count out, without a list for them', () => {
        useSiteCwd({ 'config/statistics.yaml': 'count:\n    - true\n    - ""\n    - category\n' })
        const pagesData = [doc({ true: 'yes', '': 'nothing', category: 'Tech' })]

        expect(getAppData({ app: {}, pagesData }).statistics).toEqual({ category: [{ name: 'Tech', amount: 1 }] })
        expect(warnings()).toEqual([0, 1].map(
            (index) => `${PREFIX}ignoring count[${index}], expected the name of a frontmatter key`,
        ))
    })

    it('counts a quoted boolean name as the frontmatter key of that text', () => {
        useSiteCwd({ 'config/statistics.yaml': 'count:\n    - "true"\n' })

        expect(getAppData({ app: {}, pagesData: [doc({ true: 'yes' })] }).statistics)
            .toEqual({ true: [{ name: 'yes', amount: 1 }] })
        expect(warnings()).toEqual([])
    })

    // 2.2.2 looked for the key with its spaces and named the list with them.
    it('counts the trimmed key for a padded name under count, not a key with the spaces', () => {
        useSiteCwd({ 'config/statistics.yaml': 'count:\n    - " category "\n' })
        const pagesData = [doc({ category: 'Tech' }), doc({ ' category ': 'Padded' })]

        expect(getAppData({ app: {}, pagesData }).statistics).toEqual({ category: [{ name: 'Tech', amount: 1 }] })
        expect(warnings()).toEqual([])
    })

    it('counts a padded name beside the plain one once and warns', () => {
        useSiteCwd({ 'config/statistics.yaml': 'count:\n    - category\n    - " category "\n' })

        expect(Object.keys(getAppData({ app: {}, pagesData: PAGES }).statistics)).toEqual(['category'])
        expect(warnings()).toEqual([`${PREFIX}ignoring count[1], "category" is already listed`])
    })

    it('is synchronous', () => {
        useSiteCwd({ 'config/statistics.yaml': CONFIG })

        expect(getAppData({ app: {}, pagesData: [] })).not.toBeInstanceOf(Promise)
    })
})
