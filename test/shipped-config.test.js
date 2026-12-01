import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadYaml } from '@nera-static/test-utils'
import { defaults, normalizeConfig } from '../src/config.js'
import { ROOT } from './helpers.js'

// `nera add statistics` copies this file into a site that has none. It
// carries three sample keys, so a new site counts something at once; the
// plugin's own default is no key.
const shipped = path.join(ROOT, 'config/statistics.yaml')

/** The shipped file read as a build reads it, plus the warnings it gave. */
function read() {
    const warnings = []
    return { config: normalizeConfig(loadYaml(shipped), { warn: (message) => warnings.push(message) }), warnings }
}

describe('config/statistics.yaml', () => {
    it('reads without a warning', () => {
        expect(read().warnings).toEqual([])
    })

    it('sets every key but the sample keys to its default', () => {
        expect({ ...read().config, count: [] }).toEqual(defaults())
    })

    it('ships the three sample keys', () => {
        expect(read().config.count).toEqual(['category', 'topic', 'tags'])
    })
})

describe('README.md', () => {
    it('shows the shipped config file as it is', () => {
        const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf-8')

        expect(readme).toContain(`\`\`\`yaml\n${fs.readFileSync(shipped, 'utf-8')}\`\`\``)
    })
})

describe('package.json files', () => {
    // index.js imports src/, so a tarball without it fails on import.
    it('ships the config, the entry point, src/ and the views with their bin', () => {
        const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))

        expect(pkg.files).toEqual(expect.arrayContaining(['bin', 'config', 'index.js', 'src', 'views']))
    })
})
