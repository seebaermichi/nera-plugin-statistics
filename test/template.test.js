import { describe, expect, it } from 'vitest'
import { renderTemplate } from './helpers.js'

// The three shipped views, rendered from an `app.statistics` as the hook
// writes it. Markup and class names are the public contract a site styles
// against, so every expectation is the whole string: these are the bytes
// 2.2.2 rendered.

const STATISTICS = {
    category: [
        { name: 'Design', amount: 1 },
        { name: 'T & <b>', amount: 2 },
    ],
    // A configured key no page sets: no block at all.
    topic: [],
    year: [{ name: '2024', amount: 3 }],
}

const withStatistics = (statistics) => ({ app: { statistics } })

const block = (title, inner) => (
    `<div class="statistics__category"><h3 class="statistics__title">${title}</h3>${inner}</div>`
)

describe('statistics.pug', () => {
    const table = (rows) => (
        '<table class="statistics__table"><thead><tr>' +
            '<th class="statistics__header">Name</th><th class="statistics__header">Count</th>' +
            `</tr></thead><tbody>${rows}</tbody></table>`
    )
    const row = (name, amount) => (
        `<tr class="statistics__row"><td class="statistics__cell">${name}</td>` +
            `<td class="statistics__cell statistics__cell--count">${amount}</td></tr>`
    )

    it('renders a titled table per key that has values, in the order given', () => {
        expect(renderTemplate('statistics', withStatistics(STATISTICS))).toBe(
            '<div class="statistics">' +
                block('Category', table(row('Design', 1) + row('T &amp; &lt;b&gt;', 2))) +
                block('Year', table(row('2024', 3))) +
                '</div>',
        )
    })

    it('renders the empty wrapper when no key has values', () => {
        expect(renderTemplate('statistics', withStatistics({}))).toBe('<div class="statistics"></div>')
        expect(renderTemplate('statistics', withStatistics({ topic: [] }))).toBe('<div class="statistics"></div>')
    })

    it('renders nothing without app.statistics', () => {
        expect(renderTemplate('statistics', { app: {} })).toBe('')
    })
})

describe('statistics-cards.pug', () => {
    const cards = (inner) => `<div class="statistics__cards">${inner}</div>`
    const card = (name, amount) => (
        `<div class="statistics__card"><div class="statistics__card-name">${name}</div>` +
            `<div class="statistics__card-count">${amount}</div></div>`
    )

    it('renders a titled group of cards per key that has values, in the order given', () => {
        expect(renderTemplate('statistics-cards', withStatistics(STATISTICS))).toBe(
            '<div class="statistics statistics--cards">' +
                block('Category', cards(card('Design', 1) + card('T &amp; &lt;b&gt;', 2))) +
                block('Year', cards(card('2024', 3))) +
                '</div>',
        )
    })

    it('renders the empty wrapper when no key has values', () => {
        expect(renderTemplate('statistics-cards', withStatistics({ topic: [] }))).toBe(
            '<div class="statistics statistics--cards"></div>',
        )
    })

    it('renders nothing without app.statistics', () => {
        expect(renderTemplate('statistics-cards', { app: {} })).toBe('')
    })
})

describe('statistics-list.pug', () => {
    const list = (items) => `<ul class="statistics__list">${items}</ul>`
    const item = (name, amount) => (
        `<li class="statistics__item"><span class="statistics__name">${name}</span>` +
            `<span class="statistics__count">${amount}</span></li>`
    )

    it('renders a titled list per key that has values, in the order given', () => {
        expect(renderTemplate('statistics-list', withStatistics(STATISTICS))).toBe(
            '<div class="statistics statistics--list">' +
                block('Category', list(item('Design', 1) + item('T &amp; &lt;b&gt;', 2))) +
                block('Year', list(item('2024', 3))) +
                '</div>',
        )
    })

    it('renders the empty wrapper when no key has values', () => {
        expect(renderTemplate('statistics-list', withStatistics({ topic: [] }))).toBe(
            '<div class="statistics statistics--list"></div>',
        )
    })

    it('renders nothing without app.statistics', () => {
        expect(renderTemplate('statistics-list', { app: {} })).toBe('')
    })
})
