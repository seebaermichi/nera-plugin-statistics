import fs from 'node:fs'
import path from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { $, buildSite, makeSite, readPublic } from '@nera-static/test-utils'
import { ROOT, TEMPLATES, VIEWS } from './helpers.js'

// End to end through core's real pipeline: a throwaway site loads this
// repo's index.js as a local plugin, carries the shipped views under
// views/vendor/plugin-statistics/ as `npx nera-statistics` puts them there,
// includes them in its layout, and `run()` builds it.

const ENTRY = path.join(ROOT, 'index.js')

const VENDOR = Object.fromEntries(TEMPLATES.map((file) => (
    [`views/vendor/plugin-statistics/${file}`, fs.readFileSync(path.join(VIEWS, file), 'utf-8')]
)))

const SHIPPED_CONFIG = fs.readFileSync(path.join(ROOT, 'config/statistics.yaml'), 'utf-8')

const LAYOUT = [
    'doctype html',
    'html',
    '    body',
    '        main!= content',
    '        aside',
    '            include /vendor/plugin-statistics/statistics',
    '            include /vendor/plugin-statistics/statistics-cards',
    '            include /vendor/plugin-statistics/statistics-list',
].join('\n')

const markdown = (frontmatter) => ['---', ...frontmatter, '---', 'Text', ''].join('\n')

const PAGES = {
    'pages/index.md': markdown(['layout: layout.pug', 'title: Home']),
    'pages/blog/first.md': markdown(['layout: layout.pug', 'category: Tech', 'tags: [frontend, css]', 'year: 2024']),
    'pages/blog/second.md': markdown(['layout: layout.pug', 'category: Design', 'tags: frontend', 'year: 2023']),
    'pages/blog/third.md': markdown(['layout: layout.pug', 'category: Tech', 'tags:', '    - css', '    - Zines']),
    // No layout: Nera writes no page for it, the plugin counts it all the same.
    'pages/drafts/draft.md': markdown(['category: Tech', 'year: 2024']),
}

const site = (files) => makeSite({
    plugins: { statistics: ENTRY },
    files: { ...VENDOR, ...PAGES, 'views/layout.pug': LAYOUT, ...files },
})

/** The blocks of one template on the page at `rel`: `{ Title: ['name amount', …] }`. */
function blocks(root, rel, wrapper, item, name, amount) {
    const page = $(readPublic(root, rel))
    return Object.fromEntries(page(`${wrapper} .statistics__category`).map((_, el) => {
        const block = page(el)
        const rows = block.find(item).map((__, row) => (
            `${page(row).find(name).text()} ${page(row).find(amount).text()}`
        )).get()
        return [[block.find('.statistics__title').text(), rows]]
    }).get())
}

const table = (root, rel) => blocks(
    root, rel, '.statistics:not(.statistics--cards):not(.statistics--list)',
    '.statistics__row', '.statistics__cell:first-child', '.statistics__cell--count',
)
const cards = (root, rel) => blocks(
    root, rel, '.statistics--cards', '.statistics__card', '.statistics__card-name', '.statistics__card-count',
)
const list = (root, rel) => blocks(
    root, rel, '.statistics--list', '.statistics__item', '.statistics__name', '.statistics__count',
)

describe('a site with the shipped config/statistics.yaml', () => {
    let root
    let warnings

    beforeAll(async () => {
        root = site({ 'config/statistics.yaml': SHIPPED_CONFIG })
        warnings = (await buildSite(root)).warnings
    }, 60_000)

    it('builds without warnings', () => {
        expect(warnings).toEqual([])
    })

    it('renders a block per key that has values, by name, on every page', () => {
        // No page sets `topic`: no block. The draft counts for `category`.
        const expected = {
            Category: ['Design 1', 'Tech 3'],
            Tags: ['css 2', 'frontend 2', 'Zines 1'],
        }

        expect(table(root, 'index.html')).toEqual(expected)
        expect(table(root, 'blog/first.html')).toEqual(expected)
    })

    it('renders the same numbers through all three templates', () => {
        expect(cards(root, 'index.html')).toEqual(table(root, 'index.html'))
        expect(list(root, 'index.html')).toEqual(table(root, 'index.html'))
    })

    it('renders the markup the README documents', () => {
        const html = $(readPublic(root, 'index.html')).html('.statistics--list .statistics__category:first-child')

        expect(html.replace(/\s*\n\s*/g, '')).toBe(
            '<div class="statistics__category">' +
                '<h3 class="statistics__title">Category</h3>' +
                '<ul class="statistics__list">' +
                '<li class="statistics__item"><span class="statistics__name">Design</span>' +
                '<span class="statistics__count">1</span></li>' +
                '<li class="statistics__item"><span class="statistics__name">Tech</span>' +
                '<span class="statistics__count">3</span></li>' +
                '</ul></div>',
        )
    })
})

describe('a site that counts a number key, the most used value first', () => {
    let root
    let warnings

    beforeAll(async () => {
        root = site({
            'config/statistics.yaml': 'count:\n    - year\n    - tags\ndisplay:\n    sort_by: count\n    sort_order: desc\n',
        })
        warnings = (await buildSite(root)).warnings
    }, 60_000)

    it('builds without warnings', () => {
        expect(warnings).toEqual([])
    })

    it('renders the blocks in the order of the config, values with the same count as the pages are read', () => {
        // Core reads blog/first.md, second.md, third.md, then drafts/.
        expect(list(root, 'index.html')).toEqual({
            Year: ['2024 2', '2023 1'],
            Tags: ['frontend 2', 'css 2', 'Zines 1'],
        })
        expect(Object.keys(list(root, 'index.html'))).toEqual(['Year', 'Tags'])
    })
})

describe('a site without config/statistics.yaml', () => {
    let root
    let warnings

    beforeAll(async () => {
        root = site({})
        warnings = (await buildSite(root)).warnings
    }, 60_000)

    it('builds with the one warning and renders the empty wrappers', () => {
        const page = $(readPublic(root, 'index.html'))

        expect(warnings).toEqual(['⚠️ plugin-statistics: config/statistics.yaml: no count properties configured'])
        expect(page('.statistics')).toHaveLength(3)
        expect(page('.statistics__category')).toHaveLength(0)
        expect(page('main').text()).toContain('Text')
    })
})

describe('a site where another plugin adds a page', () => {
    // A local plugin that runs after this one (alphabetically) and adds a
    // page, as the tag overview pages of plugin-tags are added.
    const GENERATOR = [
        'export function getMetaData({ pagesData = [] } = {}) {',
        '    const file = { href: \'/generated.html\', dirname: \'/\', filename: \'generated.html\' }',
        '    const meta = { ...file, layout: \'layout.pug\', category: \'Generated\' }',
        '    return [...pagesData, { content: \'<p>Generated</p>\', meta }]',
        '}',
        '',
    ].join('\n')

    const build = async (files) => {
        const root = site({
            'config/statistics.yaml': 'count:\n    - category\n',
            'plugins/zz-generated/index.js': GENERATOR,
            ...files,
        })
        const { warnings } = await buildSite(root)
        return { root, warnings }
    }

    it('does not count that page by default', async () => {
        const { root, warnings } = await build({})

        expect(warnings).toEqual([])
        expect(list(root, 'generated.html')).toEqual({ Category: ['Design 1', 'Tech 3'] })
    }, 60_000)

    it('counts it when config/plugin-order.yaml runs this plugin last', async () => {
        // In the site the plugin's name is its folder; installed from npm it is `plugin-statistics`.
        const { root, warnings } = await build({
            'config/plugin-order.yaml': 'plugin-order:\n    - end:\n          - statistics\n',
        })

        expect(warnings).toEqual([])
        expect(list(root, 'generated.html')).toEqual({ Category: ['Design 1', 'Generated 1', 'Tech 3'] })
    }, 60_000)
})
