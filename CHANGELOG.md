# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.3.0] - 2026-12-02

For a site whose `config/statistics.yaml` lists its keys as text under `count` and sets `display.sort_by` to `name` or `count` and `display.sort_order` to `asc` or `desc` (or leaves them out), no action is needed on upgrade: `app.statistics` holds the same lists in the same order as in 2.2.2, and the three templates, their markup and class names are unchanged, so published templates need no update. What to look at:

-   a build log that is checked for the plugin's warning: its text changed (under Changed),
-   a build whose config folder is not `config/` (under Added),
-   an entry of `count` that is no text, such as a number, `true` or `false`, a nested list or `""`, or has spaces around it in quotes (under Changed),
-   a build log that must stay free of warnings: config values the plugin ignored silently now warn (under Added).

### Added

-   `config/statistics.yaml` is read from the config folder as Nera passes it to the plugin (`app.folders.config`), `config/` by default. The plugin used to read `config/` only. In a build whose config folder is another one, a `statistics.yaml` left in `config/` is no longer found: nothing is counted, and the build prints the warning below. Move the file into the config folder the build uses.
-   Config checks, each with a warning that names `config/statistics.yaml` and the place (`count[0]` is the first entry): an unknown key at the top level or under `display` (also a name every JavaScript object inherits, such as `constructor:`), a `display` that is no mapping, a `sort_by` that is neither `name` nor `count`, a `sort_order` that is neither `asc` nor `desc`, a name that is listed a second time under `count`, and a file whose top level is no mapping. All of these were ignored without a word and still give the same result: `sort_by: Count` orders by name, `sort_order: DESC` ascending, a name listed twice counts once. The README lists every message under Warnings.
-   An empty `count: []` prints the "no count properties configured" warning too. Only a missing `count` and one that is no list did.
-   `src/` is part of the package: `index.js` holds the hook, `src/config.js` the config, `src/statistics.js` the counting.

### Changed

-   The plugin's warning carries the plugin's name and the file, like every warning of the Nera plugins. A config that names no key to count printed

    ```text
    ⚠️ No count properties configured in statistics.yaml
    ```

    and now prints

    ```text
    ⚠️ plugin-statistics: config/statistics.yaml: no count properties configured
    ```

    A `count` that is no list (`count: category`) prints a line of its own before it: `ignoring count, expected a list of frontmatter keys`. The result is the same as before, an empty `app.statistics`.
-   An entry of `count` must be text. A number (`- 2024`), a boolean (`- true`), an empty entry, an empty text (`- ""`, also one of spaces only), a mapping or a nested list (`- [category]`) is left out with a warning, and `app.statistics` gets no list for it. 2.2.2 turned each into text and used that as the key: `- 2024` counted the frontmatter key `2024` into `app.statistics["2024"]`, `- true` the frontmatter key `true` into `app.statistics["true"]`, `- [category]` the key `category`; `- ""` gave a list `app.statistics[""]`, an empty entry a list named `null` and a mapping a list named `[object Object]`, all three empty on any real site. To count a frontmatter key that is a number or a boolean, quote it: `- "2024"`, `- "true"`.
-   A name under `count` is trimmed: `- " category "` counts the key `category` into `app.statistics.category`. 2.2.2 took the name with its spaces: it counted a frontmatter key that carried the same spaces (`" category ": Tech`) into `app.statistics[" category "]`, and that list was empty when no page had such a key. A padded name beside the plain one (`- category` and `- " category "`) now counts once, with the warning for a name listed twice.
-   Node.js: `engines` declares `>=22.12.0` (was `>=20.0.0`), the real floor of the toolchain and the same as `@nera-static/core` since 4.17.0. The code itself still runs on Node 20, where `npm install` now prints an `EBADENGINE` warning; Node 20 is past its end of life and no longer tested.
-   `@nera-static/plugin-utils` raised to `^1.10.0`, for the shared config reader, logger and sort order.
-   `npx nera-statistics` publishes every file under the package's `views/` instead of a list of the same three files. What lands in the site is the same.
-   The shipped `config/statistics.yaml` carries a comment header, 4 spaces and unquoted values. Keys and values are the same; a site's own file needs no change.
-   The README follows the outline of the Nera plugins: Usage before Configuration, a key table and the shipped file, the sections "What is counted", "Sort order" and "Which pages are counted", a Warnings section, no Author and Links sections. It no longer says the templates render nothing without a config: they render their empty wrapper `<div class="statistics">`, as they always did.
-   `npm test` runs the suite once (`vitest run`); `npm run test:watch` is the watch mode. `npm run lint` runs `nera-stan`.

### Fixed

-   A key is counted only where a page's own frontmatter sets it. `__proto__` under `count` is a key like any other; in 2.2.2 it replaced the prototype of `app.statistics` instead of adding a list.
-   The hook always returns `app` with `statistics`. Called without `app`, or with a `pagesData` that is no list, 2.2.2 returned `app` (or `{}`) without the key. An entry of `pagesData` that is `null` is skipped instead of throwing. Nera never calls the hook in these ways; another caller might.
-   The hook takes its argument as `{ app, pagesData }` like every Nera plugin, so `getAppData(null)` throws a `TypeError`; 2.2.2 returned `{}`. Called without an argument it returns `{ statistics }`. Nera always passes the object.

## [2.2.2] - 2026-10-08

### Fixed

-   The README now describes the `theme/` site layout that `nera new`
    scaffolds. Template Publishing showed templates landing in root
    `views/vendor/plugin-statistics/`; it now shows `theme/views/vendor/…`,
    with one note for sites still on the root-`views/` layout, and the
    relative-include explanation names the scaffolded base layout
    `theme/views/layouts/layout.pug` instead of `views/layouts/`.
    Compatibility notes that the `theme/` layout needs Nera v4.6.0+ and themed
    publishing plugin-utils 1.5.0+

## [2.2.1] - 2026-07-22

Full README audit against the code. Everything documented was verified by
executing it — the hook against real YAML, the publish script in a temp project,
and the templates rendered with pug.

### Fixed

-   **mapping values no longer produce an `[object Object]` row.**
    `author: {name: …, url: …}` is an ordinary frontmatter shape, and
    stringifying it put user-visible garbage into the rendered table rather than
    failing the build. Mappings and nested arrays are now ignored, like `null`
    and empty strings. `Date` values are deliberately still counted: an unquoted
    `date: 2024-05-01` is parsed into a Date by the YAML loader, so dropping
    every non-primitive would have silently stopped counting a field that counts
    today
-   the README claimed publishing "skips templates that already exist". The
    check is on the **directory** — if `views/vendor/plugin-statistics/` exists,
    the command copies nothing and still exits 0, even when a file inside it is
    missing. Documented accurately, including the fact that **upgrading never
    updates published templates** without `--force`
-   **Node.js** in Compatibility said `>= 18`; the real floor has been
    `>=20.0.0` since 2.2.0
-   the Styling section omitted `.statistics--cards` and `.statistics--list`,
    the two block modifiers that distinguish the card and list layouts from the
    table layout

### Added

-   Configuration now states that `config/statistics.yaml` is **required**, that
    `count` must be a YAML list (`count: category` is silently rejected), and
    what a missing or invalid `count` produces
-   a note that `sort_by: count` inherits `sort_order: asc` and therefore lists
    the *least* used values first — a most-popular-first list needs both keys
-   documentation that counting is case-sensitive while sorting is not, so
    `Tech` and `tech` split into two adjacent entries
-   documentation that counts include pages with no `layout`, which the
    generator never renders, and exclude pages generated by other plugins such
    as `@nera-static/plugin-tags` — with the `config/plugin-order.yaml` opt-in
    for sites that want them
-   `## 📊 Generated Output` now shows the real markup of all three templates,
    generated from the shipped `.pug` files and diffed against them, instead of
    a sentence restating `app.statistics`
-   `## 🤝 Contributing`, linking to the Nera contributing guide
-   `**Plugin Utils**: ^1.2.0` in Compatibility, and the reason the floor is
    load-bearing
-   a statement that the BEM class names are a public contract, so renaming one
    is a major bump

### Changed

-   Template Publishing is its own `## 🛠️` section instead of a `###` buried
    under Usage
-   the Usage example includes **one** template rather than all three stacked,
    which rendered the same statistics three times over
-   Development uses `npx vitest run`; `npm test` is Vitest in watch mode and
    never exits
-   the Nera compatibility line names v4.1.0 as a baseline rather than an
    unexplained requirement, and points out that the optional plugin-order
    technique needs v4.2.0+ and the root-absolute include form v4.3.0+

### Migration from v2.2.0

Nothing to do for a correctly configured site, and no template markup changed —
you do **not** need to re-publish templates for this release.

The one behaviour change: a frontmatter property whose value is a **mapping** or
a **nested list** is no longer counted. Previously each one added an entry named
`[object Object]`. If your rendered statistics contained such a row, it now
disappears; nothing that was displaying a real value changes. Counting a mapping
was never useful, so if you want those pages counted, add a scalar field
(`author_name: Ada`) and count that instead.

## [2.2.0] - 2026-07-21

### Changed

-   raised minimum Node from 18 to 20; Node 18 reached end-of-life on
    2025-04-30 and the dev toolchain requires Node 20+

## [2.1.0] - 2026-07-20

### Fixed

-   **non-string frontmatter no longer crashes the build.** Sorting called
    `.toUpperCase()` on the raw value, so `year: 2024` — a Number once YAML is
    parsed — threw `TypeError: a.name.toUpperCase is not a function`. Values are
    now coerced to strings before grouping and sorting. This only ever fired
    with two or more distinct values, because a comparator is never invoked for
    a one-element array, so it passed on small sites and broke on real content
-   **list values are counted entry by entry.** `tags: [frontend, css]` now adds
    one to each tag. Previously a YAML list crashed the build by the same route,
    and even a single-page site produced one opaque entry per page rather than a
    per-tag count — despite `tags` being in the shipped default config and the
    documented output showing per-tag counts
-   **`0` and `false` are counted.** A truthiness check silently dropped them,
    so `revision: 0` or `featured: false` vanished from the statistics with no
    warning
-   a page with no `meta` at all no longer throws
-   the README's template includes were root-relative
    (`include views/vendor/...`), which resolves relative to the including file
    and becomes `views/layouts/views/vendor/...`. Corrected to `../vendor/...`
-   the README's template publishing command was not a valid `npx` invocation

### Added

-   `--force` flag on `nera-statistics`, to re-publish templates over an
    existing `views/vendor/plugin-statistics/` and discard local edits. Without
    it, publishing still skips existing files
-   `CHANGELOG.md` is now included in the published package

### Removed

-   `display.show_counts` from the shipped config and the README. It has never
    been read by the plugin — the only display settings that do anything are
    `sort_by` and `sort_order`

### Changed

-   config is read per invocation instead of at import time, so edits during
    `npm run dev` take effect without a restart
-   `@nera-static/plugin-utils` raised to `^1.2.0`, which is where `--force` and
    the project-shape validation landed
-   `eslint.config.js` no longer imports `globals` and `@eslint/js`, neither of
    which was declared — lint could fail under a strict `npm ci` install
-   CI runs Node 20 and 22 with `fail-fast: false`. The Node 18 leg failed on
    `main` regardless of any source change, because the dev-only `cheerio`
    dependency needs a global `File`. `engines` stays `>=18`: consumers never
    install devDependencies

### Migration from v2.0

Backward-compatible with v2.0.0 for string-valued frontmatter, which is the only
case that worked before. Two things worth checking:

-   **`name` is always a string now.** If a site had a single page with
    `year: 2024`, `app.statistics.year[0].name` was the Number `2024` and is now
    the string `'2024'`. Templates render both identically; only code doing a
    strict `===` against a number is affected.
-   **List values change shape.** `app.statistics.tags` now holds one entry per
    tag instead of one per page. Any site with two or more tagged pages could
    not build at all before this release, so nothing working can regress.

## [2.0.0] - 2025-07-19

### Added

-   Full ES Module support
-   Modern plugin architecture using @nera-static/plugin-utils
-   Multiple template styles (table, cards, list)
-   Comprehensive test suite with Vitest
-   ESLint configuration
-   Template publishing via bin script
-   BEM CSS class structure
-   Enhanced configuration options

### Changed

-   **BREAKING**: Migrated from CommonJS to ES Modules
-   **BREAKING**: Updated plugin API to use getAppData() function
-   **BREAKING**: Changed package name to @nera-static/plugin-statistics
-   Improved error handling and logging
-   Modernized code structure and documentation
-   Enhanced template system with mixins

### Fixed

-   Better handling of missing metadata properties
-   Improved sorting algorithm
-   More robust configuration loading

### Removed

-   **BREAKING**: Removed dependency on legacy plugin-helper
-   **BREAKING**: Removed support for Node.js < 18

## [1.0.0] - 2019-12-05

### Added

-   Basic statistics counting functionality
-   Simple YAML configuration
-   Basic Pug template
