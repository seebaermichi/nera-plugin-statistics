# @nera-static/plugin-statistics

[![Test](https://github.com/seebaermichi/nera-plugin-statistics/actions/workflows/test.yml/badge.svg)](https://github.com/seebaermichi/nera-plugin-statistics/actions/workflows/test.yml)
[![npm version](https://img.shields.io/npm/v/@nera-static/plugin-statistics)](https://www.npmjs.com/package/@nera-static/plugin-statistics)

A plugin for the [Nera](https://github.com/seebaermichi/nera) static site generator that counts how often each value of a frontmatter key occurs across your pages: how many pages per category, per topic, per tag or per any other key. It ships three Pug templates that show the counts as a table, as cards or as a list.

📖 **Documentation:** [nera.js.org](https://nera.js.org)

## ✨ Features

-   Counts the values of any frontmatter key, such as `category`, `topic` or `tags`
-   Any number of keys from one config file
-   A list value is counted entry by entry; numbers and booleans count under their text
-   Each list ordered by name or by count, ascending or descending
-   The counts in every template as `app.statistics`
-   Three ready-made Pug templates (table, cards, list) with BEM class names
-   A config value the plugin cannot use prints a warning; the build goes on
-   Static output, no script in the browser

## 🚀 Installation

```bash
nera add statistics
```

`nera add` installs the package, copies `config/statistics.yaml` into your site when it has none, and publishes the templates (see [Template Publishing](#️-template-publishing)). By hand:

```bash
npm install @nera-static/plugin-statistics
npx nera-statistics
```

Nera detects the plugin and applies it during `nera build`. Without a `config/statistics.yaml` the plugin counts nothing and says so in a [warning](#️-warnings): copy the file from [Configuration](#️-configuration) when you install by hand.

## 🧩 Usage

Give your pages the keys to count in their frontmatter:

```yaml
---
title: My Blog Post
category: Tech
topic: JavaScript
tags: [frontend, css]
---
```

Name those keys in `config/statistics.yaml`:

```yaml
count:
    - category
    - topic
    - tags
```

Include **one** of the three published templates where the counts should appear. They show the same data in three ways, so including all three shows it three times:

```pug
include /vendor/plugin-statistics/statistics
```

`statistics` is the table, `statistics-cards` the cards and `statistics-list` the list (see [Generated Output](#-generated-output)). The templates start their headings at `h3`, so place the include under an `h2` of your own.

The path with a leading `/` works from every template (Nera v4.3.0 or later). A relative path is relative to the **including file**: from `theme/views/layouts/layout.pug` it is `include ../vendor/plugin-statistics/statistics`.

Or write the markup yourself from `app.statistics`:

```pug
- var categories = (app.statistics && app.statistics.category) || []

if categories.length
    ul
        each item in categories
            li #{ item.name } (#{ item.amount })
```

`app.statistics` is always there, `{}` when nothing is configured. A list exists only for a key that `config/statistics.yaml` names, so guard the list as above instead of assuming it.

## ⚙️ Configuration

`config/statistics.yaml` in your site. **The plugin needs this file**: it has no key to count by default, so without the file, or without an entry under `count`, `app.statistics` is `{}` and the build prints a [warning](#️-warnings).

| Key | Default | Meaning |
|---|---|---|
| `count` | `[]` | The frontmatter keys to count, as a list. Each entry is the name of a key and the name of its list: `app.statistics.<key>`. |
| `display.sort_by` | `name` | What every list is ordered by: `name` or `count`. |
| `display.sort_order` | `asc` | `asc`: A to Z, or the smallest count first. `desc`: Z to A, or the largest count first. |

**`count` is a list, also for a single key.** `count: category` is one text, not a list: the plugin warns and counts nothing. Write it as

```yaml
count:
    - category
```

An entry of `count` that is no text (a number, `true` or `false`, a mapping, a nested list, an empty entry or `""`) and a name that is listed a second time are left out with a warning; to count a frontmatter key that is a number or a boolean, quote it (`- "2024"`, `- "true"`). Spaces around a quoted name are dropped: `- " category "` counts the key `category`. A `sort_by` that is neither `name` nor `count`, or a `sort_order` that is neither `asc` nor `desc` (also `DESC`), warns and keeps its default; a key the plugin does not know warns and is ignored. The file is looked up in the config folder as Nera passes it to the plugin (`app.folders.config`), `config/` by default, and only there: when a build uses another config folder, a `statistics.yaml` in `config/` is not read. It is read on every build, so `nera dev` picks up an edit without a restart.

The file the package ships, and `nera add` copies:

```yaml
# Default configuration for @nera-static/plugin-statistics.
#
# This file is documentation and a starting point. The plugin reads
# config/statistics.yaml from YOUR project root, not from this package: copy
# this file there and edit it. Without the file, or without an entry under
# `count`, the plugin counts nothing and says so in a warning.

# The frontmatter keys to count, always as a list, also for a single key.
# Each key gets a list app.statistics.<key> with one { name, amount } per
# value the pages give it. The three below are examples.
count:
    - category
    - topic
    - tags

# How every list is ordered. `sort_by` is name (the default, without regard
# to case) or count. `sort_order` is asc (the default: A to Z, or the
# smallest count first) or desc. For the most used values first, set
# sort_by: count and sort_order: desc.
display:
    sort_by: name
    sort_order: asc
```

## What is counted

Any frontmatter key can be counted, and its value does not have to be text:

-   **A list** is counted entry by entry: `tags: [frontend, css]` adds one to `frontend` and one to `css`. An entry a page lists twice counts twice.
-   **Numbers and booleans** count under their text: `year: 2024` appears as `2024`, `featured: false` as `false`. `0` and `false` are values and count. A number and the same number in quotes are one value.
-   **`null`, an empty value and an empty text** count as nothing, as does a page without the key.
-   **A mapping** counts as nothing: `author: { name: Ada, url: … }` has no single name it could be counted under. Count a plain key instead (`author_name: Ada`). The same holds for a list inside a list.
-   **A date** counts under its full text. An unquoted `date: 2024-05-01` is read as a date, not as text, and its text is long and depends on the time zone of the machine that builds (`Wed May 01 2024 02:00:00 GMT+0200 …`). Quote the value (`date: "2024-05-01"`) to count it as written.

Values are compared exactly: `Tech` and `tech` are two values, as are `Tech` and `Tech ` in quotes. Keep the spelling the same across your pages.

## Sort order

`sort_by` and `sort_order` are independent, and both apply to every list. For the most used values first, the usual wish, set both:

```yaml
display:
    sort_by: count
    sort_order: desc
```

`sort_by: count` alone keeps `sort_order: asc` and lists the least used values first.

By name, the order does not look at case (`art`, `Design`, `tech`) and is the same on every machine, whatever its language: digits come before letters, and letters outside A to Z, such as `ä`, after `z`. Numbers are ordered as text, so `10` comes before `9`.

Entries the order cannot tell apart stay in the order their values first occur in the pages, in both directions. That concerns values with the same count under `sort_by: count`, and names that differ only in case (`Tech`, `tech`) under `sort_by: name`. Nera reads `pages/` in the order of the file names, going into a folder at the place of its name.

## Which pages are counted

Every Markdown file under `pages/` counts, including a page Nera does not render because its frontmatter has no `layout`. A draft without a layout still counts.

Pages **another plugin generates**, such as the tag overview pages of `@nera-static/plugin-tags`, are not counted: plugins run in alphabetical order, and `plugin-statistics` runs before `plugin-tags` creates them. That is usually what you want, because a generated overview page would be counted on top of your own pages.

To count generated pages too, run the plugin last, in `config/plugin-order.yaml` (Nera v4.2.0 or later):

```yaml
plugin-order:
    - end:
          - plugin-statistics
```

This changes every number.

## 🛠️ Template Publishing

```bash
npx nera-statistics
```

copies three files:

```
theme/views/vendor/plugin-statistics/
├── statistics.pug         # table
├── statistics-cards.pug   # cards
└── statistics-list.pug    # list
```

The destination is **theme-aware**: with a `theme/` folder (what `nera new` scaffolds) it is under `theme/views/`, and on an older site without one it is the root `views/vendor/plugin-statistics/`.

Publishing **skips** when `…/vendor/plugin-statistics/` already exists, so your edits are never overwritten, and so **upgrading the plugin never updates your published templates**. The check is on the folder, not on each file: a template you deleted is not restored, and the command still exits 0. To pull in the current ones, discarding your changes to them:

```bash
npx nera-statistics --force
```

## 🎨 Styling

The class names follow BEM:

```css
/* all three templates */
.statistics { }
.statistics__category { }
.statistics__title { }

/* statistics.pug, the table */
.statistics__table { }
.statistics__header { }
.statistics__row { }
.statistics__cell { }
.statistics__cell--count { }

/* statistics-cards.pug, the cards */
.statistics--cards { }
.statistics__cards { }
.statistics__card { }
.statistics__card-name { }
.statistics__card-count { }

/* statistics-list.pug, the list */
.statistics--list { }
.statistics__list { }
.statistics__item { }
.statistics__name { }
.statistics__count { }
```

`.statistics--cards` and `.statistics--list` are on the wrapper of the cards and of the list, next to `.statistics`; the table's wrapper carries `.statistics` alone.

These class names are a **public contract**. You style them from your own stylesheet, so renaming one is a breaking change and ships as a major version.

## 📊 Generated Output

The plugin adds one key to `app`:

```js
app.statistics = {
    category: [
        { name: 'Design', amount: 1 },
        { name: 'Tech', amount: 5 },
    ],
    topic: [],
    tags: [
        { name: 'css', amount: 2 },
        { name: 'frontend', amount: 6 },
    ],
}
```

Every configured key has a list, in the order of `count`, empty when no page sets the key. `name` is always text and `amount` always a number. Without a config, `app.statistics` is `{}`.

Each template renders one block per key that has values, in the order of `count`; a key with an empty list gets no block. The `h3` is the key with its first character in upper case. With `app.statistics.category = [{ name: 'Tech', amount: 5 }]`, `statistics.pug` renders (line breaks added for reading):

```html
<div class="statistics">
    <div class="statistics__category">
        <h3 class="statistics__title">Category</h3>
        <table class="statistics__table">
            <thead>
                <tr>
                    <th class="statistics__header">Name</th>
                    <th class="statistics__header">Count</th>
                </tr>
            </thead>
            <tbody>
                <tr class="statistics__row">
                    <td class="statistics__cell">Tech</td>
                    <td class="statistics__cell statistics__cell--count">5</td>
                </tr>
            </tbody>
        </table>
    </div>
</div>
```

`statistics-cards.pug`:

```html
<div class="statistics statistics--cards">
    <div class="statistics__category">
        <h3 class="statistics__title">Category</h3>
        <div class="statistics__cards">
            <div class="statistics__card">
                <div class="statistics__card-name">Tech</div>
                <div class="statistics__card-count">5</div>
            </div>
        </div>
    </div>
</div>
```

and `statistics-list.pug`:

```html
<div class="statistics statistics--list">
    <div class="statistics__category">
        <h3 class="statistics__title">Category</h3>
        <ul class="statistics__list">
            <li class="statistics__item">
                <span class="statistics__name">Tech</span>
                <span class="statistics__count">5</span>
            </li>
        </ul>
    </div>
</div>
```

When no key has values, also without a config, a template renders its wrapper alone, an empty `<div class="statistics">`.

## ⚠️ Warnings

Each problem prints one line and the build goes on:

```text
⚠️ plugin-statistics: config/statistics.yaml: no count properties configured
⚠️ plugin-statistics: config/statistics.yaml: ignoring count, expected a list of frontmatter keys
⚠️ plugin-statistics: config/statistics.yaml: ignoring count[0], expected the name of a frontmatter key
⚠️ plugin-statistics: config/statistics.yaml: ignoring count[2], "category" is already listed
⚠️ plugin-statistics: config/statistics.yaml: ignoring display, expected a mapping with sort_by and sort_order
⚠️ plugin-statistics: config/statistics.yaml: invalid display.sort_by "amount", using "name"
⚠️ plugin-statistics: config/statistics.yaml: invalid display.sort_order "DESC", using "asc"
⚠️ plugin-statistics: config/statistics.yaml: ignoring unknown key "sort_by"
⚠️ plugin-statistics: config/statistics.yaml: ignoring unknown key display."order"
⚠️ plugin-statistics: config/statistics.yaml: expected a mapping at the top level, using defaults
```

`count[0]` is the first entry of the list, `count[1]` the second. The first line appears whenever the plugin is left with no key to count: without the file, with an empty or missing `count`, and after one of the other lines when nothing usable remains. `app.statistics` is then `{}`.

A `config/statistics.yaml` that is no valid YAML stops the build with the parser's message.

## 🧩 Compatibility

-   **Nera**: v4.1.0 or later (the engine is `@nera-static/core` since 4.9; before that it was the cloned generator). The plugin uses nothing above the 4.x line. `config/plugin-order.yaml`, for [running the plugin last](#which-pages-are-counted), is read from v4.2.0; the root-absolute `include /vendor/…` needs v4.3.0 or later; the `theme/` folder layout of the examples, what `nera new` scaffolds, needs v4.6.0 or later.
-   **Node.js**: 22.12.0 or later is what the package declares (`engines`) and is tested on, the same floor as `@nera-static/core` since 4.17.0. The code still runs on Node 20 (20.19 was run; the publish command needs 20.11 or later), so a site on an older core and Node 20 keeps building; `npm install` prints an `EBADENGINE` warning there. Node 20 is past its end of life and not tested any more, so do not count on it for later releases.
-   **`@nera-static/plugin-utils`**: `^1.10.0`, which brings the shared config reader, logger and sort order.
-   **Plugin API**: `getAppData()` writes `app.statistics`.

## 🧪 Development

```bash
npm install
npm test
npm run lint
```

`npm test` runs the suite once, `npm run test:watch` in watch mode. `npm run lint` runs [`nera-stan`](https://www.npmjs.com/package/@nera-static/stan), the Nera style check. The tests cover the config, the counting and the order of the lists, the hook, the templates (rendered with Pug), the publish command and a throwaway site built with the real `@nera-static/core` in a temp directory.

## 🤝 Contributing

See the [Nera contributing guide](https://github.com/seebaermichi/nera/blob/main/CONTRIBUTING.md) and the [style guide](https://nera.js.org/docs/style-guide/). For this repo: bump the version and update `CHANGELOG.md` in the same commit as the change, and treat the config keys, `app.statistics`, the template markup and its BEM class names as public contract, so changing any of them is a major release. Releases publish from CI on a pushed `v*` tag.

## 📦 License

MIT, see [LICENSE](LICENSE).
