// @nera-static/plugin-statistics — how often each value of a frontmatter
// key occurs across the pages, for category, topic or tag overviews.
//
// `getAppData` reads config/statistics.yaml from the site (the frontmatter
// keys to count and the order of the lists) and writes `app.statistics`, one
// list of `{ name, amount }` per key. The three shipped templates render it
// as a table, as cards or as a list. The hook is synchronous; the work lives
// in src/.
import { createLogger } from '@nera-static/plugin-utils/log'
import { loadConfig } from './src/config.js'
import { countStatistics } from './src/statistics.js'

const log = createLogger('plugin-statistics')

/**
 * Adds `statistics` to `app`, keeping everything else of it. The key is
 * always there: `{}` when the config names nothing to count.
 *
 * @param {{ app?: object, pagesData?: Array<{ content: string, meta: object }> }} [data]
 * @returns {object} the new `app`
 */
export function getAppData({ app = {}, pagesData = [] } = {}) {
    const config = loadConfig({ app, warn: log.warn })
    const pages = Array.isArray(pagesData) ? pagesData : []

    return { ...app, statistics: countStatistics(pages, config) }
}
