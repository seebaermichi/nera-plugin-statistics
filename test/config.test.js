import { beforeEach, describe, expect, it } from 'vitest'
import { createLogger } from '@nera-static/plugin-utils/log'
import { captureConsole, tempDir, writeFiles } from '@nera-static/test-utils'
import { defaults, loadConfig, normalizeConfig } from '../src/config.js'

// The plugin's own logger, so the warnings read exactly as a build prints them.
const { warn } = createLogger('plugin-statistics')
const normalize = (raw) => normalizeConfig(raw, { warn })

const PREFIX = '⚠️ plugin-statistics: config/statistics.yaml: '
const NOTHING = `${PREFIX}no count properties configured`

const DISPLAY = { sort_by: 'name', sort_order: 'asc' }

let warnings

beforeEach(() => {
    warnings = captureConsole('warn')
})

describe('normalizeConfig', () => {
    it('defaults to no key to count, lists ordered by name from A to Z', () => {
        expect(defaults()).toEqual({ count: [], display: DISPLAY })
    })

    it('takes the keys in the order of the file and both display values', () => {
        const raw = { count: ['category', 'tags'], display: { sort_by: 'count', sort_order: 'desc' } }

        expect(normalize(raw)).toEqual(raw)
        expect(warnings()).toEqual([])
    })

    it('keeps the default of a display value the file leaves out or empty', () => {
        expect(normalize({ count: ['a'] }).display).toEqual(DISPLAY)
        expect(normalize({ count: ['a'], display: null }).display).toEqual(DISPLAY)
        expect(normalize({ count: ['a'], display: {} }).display).toEqual(DISPLAY)
        expect(normalize({ count: ['a'], display: { sort_by: 'count' } }).display).toEqual({
            sort_by: 'count',
            sort_order: 'asc',
        })
        expect(normalize({ count: ['a'], display: { sort_by: null, sort_order: 'desc' } }).display).toEqual({
            sort_by: 'name',
            sort_order: 'desc',
        })
        expect(warnings()).toEqual([])
    })

    it.each([
        ['is empty or missing', {}],
        ['is null', null],
        ['is undefined', undefined],
        ['has an empty count key', { count: null }],
        ['has an empty count list', { count: [] }],
        ['sets only display', { display: { sort_by: 'count' } }],
    ])('warns that nothing is counted when the config %s', (label, raw) => {
        expect(normalize(raw).count).toEqual([])
        expect(warnings()).toEqual([NOTHING])
    })

    it('warns about a count that is no list and counts nothing', () => {
        for (const value of ['category', 5, true, { category: true }]) {
            expect(normalize({ count: value })).toEqual(defaults())
        }
        expect(warnings()).toEqual(
            Array(4).fill([`${PREFIX}ignoring count, expected a list of frontmatter keys`, NOTHING]).flat(),
        )
    })

    it('warns about an entry that is no text and leaves it out', () => {
        const raw = { count: ['category', 2024, null, '', '  ', ['tags'], { key: 'topic' }, true, 'topic'] }

        expect(normalize(raw).count).toEqual(['category', 'topic'])
        expect(warnings()).toEqual([1, 2, 3, 4, 5, 6, 7].map(
            (index) => `${PREFIX}ignoring count[${index}], expected the name of a frontmatter key`,
        ))
    })

    it('says that nothing is counted when no entry is left', () => {
        expect(normalize({ count: [5] }).count).toEqual([])
        expect(warnings()).toEqual([`${PREFIX}ignoring count[0], expected the name of a frontmatter key`, NOTHING])
    })

    it('trims a name', () => {
        expect(normalize({ count: [' category '] }).count).toEqual(['category'])
        expect(warnings()).toEqual([])
    })

    it('warns about a name that is listed twice and keeps the first', () => {
        expect(normalize({ count: ['tags', 'category', ' tags '] }).count).toEqual(['tags', 'category'])
        expect(warnings()).toEqual([`${PREFIX}ignoring count[2], "tags" is already listed`])
    })

    it('takes a name every object inherits as a name like any other', () => {
        expect(normalize({ count: ['constructor', '__proto__'] }).count).toEqual(['constructor', '__proto__'])
        expect(warnings()).toEqual([])
    })

    it('warns about a display that is no mapping and keeps its defaults', () => {
        for (const value of ['count', 5, true, ['count', 'desc']]) {
            expect(normalize({ count: ['a'], display: value }).display).toEqual(DISPLAY)
        }
        expect(warnings()).toEqual(
            Array(4).fill(`${PREFIX}ignoring display, expected a mapping with sort_by and sort_order`),
        )
    })

    it('warns about a sort_by that is neither name nor count and orders by name', () => {
        for (const value of ['Count', 'amount', '', true, 1]) {
            expect(normalize({ count: ['a'], display: { sort_by: value, sort_order: 'desc' } }).display).toEqual({
                sort_by: 'name',
                sort_order: 'desc',
            })
        }
        expect(warnings()).toEqual(
            ['"Count"', '"amount"', '""', 'true', '1'].map(
                (shown) => `${PREFIX}invalid display.sort_by ${shown}, using "name"`,
            ),
        )
    })

    it('warns about a sort_order that is neither asc nor desc and orders ascending', () => {
        for (const value of ['DESC', 'descending', '', false, -1]) {
            expect(normalize({ count: ['a'], display: { sort_by: 'count', sort_order: value } }).display).toEqual({
                sort_by: 'count',
                sort_order: 'asc',
            })
        }
        expect(warnings()).toEqual(
            ['"DESC"', '"descending"', '""', 'false', '-1'].map(
                (shown) => `${PREFIX}invalid display.sort_order ${shown}, using "asc"`,
            ),
        )
    })

    it('warns about an unknown key and ignores it', () => {
        const raw = { count: ['a'], counts: ['b'], constructor: 'y', display: { sort: 'count', toString: 1 } }

        expect(normalize(raw)).toEqual({ count: ['a'], display: DISPLAY })
        expect(warnings()).toEqual([
            `${PREFIX}ignoring unknown key "counts"`,
            `${PREFIX}ignoring unknown key "constructor"`,
            `${PREFIX}ignoring unknown key display."sort"`,
            `${PREFIX}ignoring unknown key display."toString"`,
        ])
    })

    it('warns about a file whose top level is no mapping and uses the defaults', () => {
        expect(normalize(['category'])).toEqual(defaults())
        expect(normalize('category')).toEqual(defaults())
        expect(warnings()).toEqual(
            Array(2).fill([`${PREFIX}expected a mapping at the top level, using defaults`, NOTHING]).flat(),
        )
    })

    it('hands out a fresh copy of the defaults every time', () => {
        const first = defaults()
        first.count.push('changed')
        first.display.sort_by = 'count'

        expect(defaults()).toEqual({ count: [], display: DISPLAY })
        expect(normalize({ count: ['a'] })).toEqual({ count: ['a'], display: DISPLAY })
    })
})

describe('loadConfig', () => {
    const site = (files) => writeFiles(tempDir('statistics-config-'), files)
    const yaml = (key) => `count:\n    - ${key}\ndisplay:\n    sort_by: count\n`
    const read = (key) => ({ count: [key], display: { sort_by: 'count', sort_order: 'asc' } })

    it('reads config/statistics.yaml below cwd', () => {
        const cwd = site({ 'config/statistics.yaml': yaml('category') })

        expect(loadConfig({ cwd, warn })).toEqual(read('category'))
        expect(warnings()).toEqual([])
    })

    it('reads the 2-space form and quoted values the same', () => {
        const cwd = site({
            'config/statistics.yaml': 'count:\n  - category\ndisplay:\n  sort_by: "count"\n  sort_order: "asc"\n',
        })

        expect(loadConfig({ cwd, warn })).toEqual(read('category'))
        expect(warnings()).toEqual([])
    })

    it.each([
        ['is missing', {}],
        ['is empty', { 'config/statistics.yaml': '' }],
        ['holds only comments', { 'config/statistics.yaml': '# count:\n#     - category\n' }],
    ])('returns the defaults and warns that nothing is counted when the file %s', (label, files) => {
        expect(loadConfig({ cwd: site(files), warn })).toEqual(defaults())
        expect(warnings()).toEqual([NOTHING])
    })

    it('reads the file from app.folders.config, and only from there', () => {
        const cwd = site({
            'settings/statistics.yaml': yaml('moved'),
            'config/statistics.yaml': yaml('left_behind'),
        })

        expect(loadConfig({ cwd, app: { folders: { config: 'settings' } }, warn })).toEqual(read('moved'))
        expect(warnings()).toEqual([])

        expect(loadConfig({ cwd, app: { folders: { config: 'other' } }, warn })).toEqual(defaults())
        expect(warnings()).toEqual([NOTHING])
    })

    it('throws on YAML that does not parse, so the build stops', () => {
        const cwd = site({ 'config/statistics.yaml': 'count: [unclosed\n' })

        expect(() => loadConfig({ cwd, warn })).toThrow()
    })
})
