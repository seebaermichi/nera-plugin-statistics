// Counting: for each configured frontmatter key, how many times each of its
// values occurs across the pages.
//
// Frontmatter is YAML, so a value is not necessarily text: `year: 2024` is a
// number, `featured: true` a boolean, `tags: [a, b]` a list and an unquoted
// `date: 2024-05-01` a `Date`. Every value is counted under its text form,
// so grouping and ordering work on one type, and a list is counted entry by
// entry.
import { byString } from '@nera-static/plugin-utils/sort'
import { isPlainObject } from '@nera-static/plugin-utils/values'

// A value that has a name to be counted under. A mapping or a list inside a
// list has none: its text form would be a literal `[object Object]` row. A
// `Date` has one, though `typeof` calls it an object: leaving it out would
// stop counting a key that an unquoted date fills.
function hasName(value) {
    if (value instanceof Date) return true
    return typeof value !== 'object' && typeof value !== 'function'
}

/**
 * The names one frontmatter value is counted under: its entries when it is a
 * list, else itself, each as text. `null`, a missing value and `''` give
 * none; `0` and `false` are values and count.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
export function valueNames(value) {
    return (Array.isArray(value) ? value : [value])
        .filter((entry) => entry !== null && entry !== undefined && entry !== '')
        .filter(hasName)
        .map(String)
}

// The values of `key` across the pages as `{ name, amount }`, in the order
// each value first occurs. Only a key the page's own frontmatter sets counts,
// never one every object inherits (`constructor`).
function countKey(pages, key) {
    const amounts = new Map()

    for (const page of pages) {
        const meta = page?.meta
        if (!isPlainObject(meta) || !Object.hasOwn(meta, key)) continue

        for (const name of valueNames(meta[key])) {
            amounts.set(name, (amounts.get(name) ?? 0) + 1)
        }
    }
    return Array.from(amounts, ([name, amount]) => ({ name, amount }))
}

// By name without regard to case, compared by code unit so the order is the
// same on every machine; by count, the smaller first.
const COMPARE = {
    name: (a, b) => byString(a.name.toUpperCase(), b.name.toUpperCase()),
    count: (a, b) => a.amount - b.amount,
}

/**
 * `app.statistics`: one list per configured key, in the config's order, each
 * holding `{ name, amount }` per value, ordered as `display` says. A key no
 * page sets has an empty list. Entries the order does not tell apart (the
 * same count, or names that differ only in case) stay in the order their
 * values first occur in `pages`, in both directions.
 *
 * @param {Array<{ meta?: object }>} pages `pagesData` as core hands it to the hook
 * @param {{ count: string[], display: { sort_by: 'name' | 'count', sort_order: 'asc' | 'desc' } }} config
 *   a config from `normalizeConfig`
 * @returns {Record<string, Array<{ name: string, amount: number }>>}
 */
export function countStatistics(pages, { count, display }) {
    const ascending = COMPARE[display.sort_by]
    const compare = display.sort_order === 'desc' ? (a, b) => ascending(b, a) : ascending

    // fromEntries, so a key named `__proto__` is a key like any other.
    return Object.fromEntries(count.map((key) => [key, countKey(pages, key).sort(compare)]))
}
