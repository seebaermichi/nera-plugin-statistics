import path from 'node:path'
import pug from 'pug'

export const ROOT = path.resolve(import.meta.dirname, '..')
export const VIEWS = path.join(ROOT, 'views')

/** Every file the plugin ships under views/, relative to it, sorted. */
export const TEMPLATES = ['statistics-cards.pug', 'statistics-list.pug', 'statistics.pug']

/**
 * A shipped template, rendered as it stands in the package.
 *
 * @param {'statistics' | 'statistics-cards' | 'statistics-list'} name the template, without `.pug`
 * @param {object} [locals] `app` and whatever else a layout passes on
 * @returns {string}
 */
export function renderTemplate(name, locals = {}) {
    return pug.renderFile(path.join(VIEWS, `${name}.pug`), locals)
}

/**
 * One entry of `pagesData` as core hands it to the hook: a rendered page
 * with the given frontmatter.
 *
 * @param {object} [meta] the keys to count, such as `category` or `tags`
 * @returns {{ content: string, meta: object }}
 */
export function doc(meta = {}) {
    return { content: '<p>Text</p>', meta: { title: 'Page', layout: 'layout.pug', ...meta } }
}

/**
 * A list of `app.statistics` in one line per entry: `'Tech 2'`.
 *
 * @param {Array<{ name: string, amount: number }>} list
 * @returns {string[]}
 */
export const lines = (list) => list.map(({ name, amount }) => `${name} ${amount}`)
