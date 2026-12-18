// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LicenceEntry } from '../content/licences.ts'
import LicencesView from './LicencesView.vue'

const list: LicenceEntry[] = [
  { name: 'sql.js', version: '1.17.0', licence: 'MIT', url: 'https://github.com/sql-js/sql.js', group: 'runs-code' },
  { name: 'SQLite', version: '', licence: 'Public domain', url: 'https://sqlite.org/copyright.html', group: 'runs-code' },
  { name: 'vue', version: '3.5.47', licence: 'MIT', url: 'https://github.com/vuejs/core', group: 'site' },
]

afterEach(() => vi.unstubAllGlobals())

describe('licences', () => {
  it('lists what runs learners’ code apart from what runs the site, with each licence and a link to the full texts', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(list))))
    const wrapper = mount(LicencesView)
    await flushPromises()
    expect(wrapper.get('[data-testid=runs-code]').findAll('li').map((li) => li.text())).toEqual(['sql.js1.17.0MIT', 'SQLitePublic domain'])
    expect(wrapper.get('[data-testid=site]').text()).toContain('vue3.5.47MIT')
    expect(wrapper.get('[data-testid=licence-texts]').attributes('href')).toBe('/licences.txt')
  })

  it('says so when the list cannot load', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
    const wrapper = mount(LicencesView)
    await flushPromises()
    expect(wrapper.get('[role=alert]').text()).toContain("Couldn't load the licence list (404).")
  })
})
