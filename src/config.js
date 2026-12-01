// The plugin's config: config/statistics.yaml in the site, the frontmatter
// keys to count and how each list is ordered. The readers of
// @nera-static/plugin-utils/config merge the file over defaults() and warn
// about an unknown key or a bad value rather than failing the build: a bad
// entry of `count` is left out, a bad `display` value keeps its default.
//
// Unlike most plugins this one has nothing to do without its config, so a
// config that names no key to count gets a warning of its own.
import { createConfigReader, loadPluginConfig } from '@nera-static/plugin-utils/config'
import { isPlainObject, isText } from '@nera-static/plugin-utils/values'

/** The config file's name in the site's config folder, without `.yaml`. */
export const CONFIG_NAME = 'statistics'

/** The config file as the site owner knows it, the prefix of every config warning. */
export const CONFIG_FILE = `config/${CONFIG_NAME}.yaml`

/** What a list can be ordered by, the default first. */
export const SORT_BY = Object.freeze(['name', 'count'])

/** The directions a list can be ordered in, the default first. */
export const SORT_ORDERS = Object.freeze(['asc', 'desc'])

// No key to count: a site without the file gets an empty `app.statistics`.
const DEFAULTS = Object.freeze({
    count: [],
    display: Object.freeze({ sort_by: SORT_BY[0], sort_order: SORT_ORDERS[0] }),
})

const DISPLAY_VALUES = { sort_by: SORT_BY, sort_order: SORT_ORDERS }

const READERS = {
    // Every usable name once, trimmed, in the file's order.
    count(value, current, reader) {
        if (!Array.isArray(value)) return reader.ignore('count', 'a list of frontmatter keys')

        const names = []
        value.forEach((entry, index) => {
            const where = `count[${index}]`
            if (!isText(entry)) {
                reader.ignore(where, 'the name of a frontmatter key')
            } else if (names.includes(entry.trim())) {
                reader.warn(`ignoring ${where}, ${reader.show(entry.trim())} is already listed`)
            } else {
                names.push(entry.trim())
            }
        })
        return names
    },

    display(value, current, reader) {
        if (!isPlainObject(value)) return reader.ignore('display', 'a mapping with sort_by and sort_order')

        const display = { ...current }
        for (const [key, given] of Object.entries(value)) {
            if (!Object.hasOwn(DISPLAY_VALUES, key)) {
                reader.unknown('display.', key)
            } else if (given !== null) {
                // An empty key keeps its default, as at the top level.
                display[key] = DISPLAY_VALUES[key].includes(given)
                    ? given
                    : reader.bad(`display.${key}`, given, current[key])
            }
        }
        return display
    },
}

/** The full default config, a fresh copy on every call. */
export function defaults() {
    return structuredClone(DEFAULTS)
}

/**
 * The config from a parsed config/statistics.yaml: defaults() with every
 * valid key of `raw` over it. Pure apart from warnings. A config that leaves
 * `count` empty, `normalizeConfig({})` included, warns that nothing is
 * counted.
 *
 * @param {unknown} raw the parsed file (`{}` when it is missing)
 * @param {{ warn?: (message: string) => void }} [options] where warnings go
 * @returns {{ count: string[], display: { sort_by: 'name' | 'count', sort_order: 'asc' | 'desc' } }}
 */
export function normalizeConfig(raw, { warn } = {}) {
    const reader = createConfigReader({ file: CONFIG_FILE, defaults: DEFAULTS, readers: READERS, warn })
    const config = reader.normalize(raw)

    if (config.count.length === 0) reader.warn('no count properties configured')
    return config
}

/**
 * The site's config: config/statistics.yaml below `cwd`, in
 * `app.folders.config` when the build uses another config folder. Called
 * inside the hook, not at module scope, so each build (and each test) sees
 * the current file.
 *
 * @param {{ cwd?: string, app?: object, warn?: (message: string) => void }} [options]
 * @returns {ReturnType<typeof normalizeConfig>}
 */
export function loadConfig({ cwd = process.cwd(), app, warn } = {}) {
    return normalizeConfig(loadPluginConfig(CONFIG_NAME, { cwd, app }), { warn })
}
