// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { entry, serveCatalogue, submitForTest, testRouter } from '../test/harness.ts'
import ChallengesView from './ChallengesView.vue'
import { deleteDraft, getSetting, saveDraft, setSetting } from '../storage/db.ts'
import { catalogueLink } from '../shell/catalogueLink.ts'
import type { GuidedPath } from '../content/paths.ts'

const challenges = [
  entry('add-up', 'Add up', { difficulty: 'tutorial' }),
  entry('pair-sum', 'Pair sum', { aliases: ['two sum'], difficulty: 'basics' }),
  entry('edit-distance', 'Edit distance', { difficulty: 'medium' }),
  entry('top-spenders', 'Top spenders', { difficulty: 'boss', languages: ['csharp'], track: 'query-labs' }),
]

/** The catalogue is loaded once per file, so every test gets the same guided path. */
const paths: GuidedPath[] = [
  {
    id: 'ef-core',
    title: 'EF Core queries',
    summary: 'Practise the queries you write at work.',
    language: 'csharp',
    steps: [
      { skill: 'Group and aggregate', challenge: 'top-spenders' },
      { skill: 'Something else', challenge: 'edit-distance' },
    ],
  },
]

const mounted: ReturnType<typeof mount>[] = []

async function mountCatalogue(start = '/') {
  const router = await testRouter(start)
  const wrapper = mount(ChallengesView, { global: { plugins: [router] }, attachTo: document.body })
  mounted.push(wrapper)
  await vi.waitFor(() => expect(wrapper.find('[data-testid=catalogue]').exists()).toBe(true))
  return { wrapper, router }
}

const titles = (w: ReturnType<typeof mount>) => w.findAll('.name').map((n) => n.text())
const href = (w: ReturnType<typeof mount>, id: string) => w.get(`[data-testid=challenge-${id}] a`).attributes('href')

describe('catalogue', () => {
  beforeEach(async () => {
    serveCatalogue(challenges, paths)
    await setSetting('preferredLanguage', null)
    await setSetting('catalogueView', null)
    vi.stubGlobal('matchMedia', () => ({ matches: true })) // reduced motion: no glide in tests
  })
  afterEach(() => {
    for (const w of mounted.splice(0)) w.unmount()
    document.body.replaceChildren()
  })

  it('groups challenges by difficulty, said once on the group', async () => {
    const { wrapper } = await mountCatalogue('/?all=1')
    expect(wrapper.findAll('.group h2').map((h) => h.text())).toEqual(['Tutorial 1', 'Basics 1', 'Medium 1', 'Boss 1'])
    expect(titles(wrapper)).toEqual(['Add up', 'Pair sum', 'Edit distance', 'Top spenders'])
    expect(wrapper.get('[data-testid=challenge-edit-distance]').text()).not.toContain('Medium')
  })

  it('lists the language you practise, and every language on request', async () => {
    await setSetting('preferredLanguage', 'javascript')
    const { wrapper, router } = await mountCatalogue()
    expect(titles(wrapper)).toEqual(['Add up', 'Pair sum', 'Edit distance'])
    expect(wrapper.get('[data-testid=catalogue-count]').text()).toBe('3 of 3 challenges in JavaScript')

    await wrapper.get('[data-testid=all-languages]').setValue(true)
    await flushPromises()
    expect(router.currentRoute.value.query.all).toBe('1')
    expect(titles(wrapper)).toEqual(['Add up', 'Pair sum', 'Edit distance', 'Top spenders'])
    expect(wrapper.get('[data-testid=catalogue-count]').text()).toBe('4 of 4 challenges')

    await wrapper.get('.langbar [data-lang=csharp]').trigger('click')
    await wrapper.get('[data-testid=all-languages]').setValue(false)
    await flushPromises()
    expect(titles(wrapper)).toEqual(['Add up', 'Pair sum', 'Edit distance', 'Top spenders'])
    expect(wrapper.get('[data-testid=catalogue-count]').text()).toBe('4 of 4 challenges in C#')
  })

  it('greets a first visit by asking for a language, once', async () => {
    const { wrapper } = await mountCatalogue()
    const welcome = wrapper.get('[data-testid=welcome]')
    expect(welcome.text()).toContain('No account needed.')
    expect(welcome.text()).toContain('Which language do you want to practise?')
    expect(welcome.findAll('[role=radio]').map((r) => r.text())).toEqual(['JSJavaScript', 'TSTypeScript', 'PyPython', 'SQLSQL', 'C#C#', 'JavaJava'])

    await welcome.get('[data-lang=csharp]').trigger('click')

    expect(wrapper.find('[data-testid=welcome]').exists()).toBe(false)
    expect(href(wrapper, 'pair-sum')).toBe('/solve/pair-sum/csharp')
    wrapper.unmount()
    const again = await mountCatalogue()
    expect(again.wrapper.find('[data-testid=welcome]').exists()).toBe(false)
    expect(again.wrapper.get('.langbar [aria-checked=true]').text()).toContain('C#')
  })

  it('asks which language you practise first, and opens challenges in it', async () => {
    await setSetting('preferredLanguage', 'javascript')
    const { wrapper } = await mountCatalogue()
    const picker = wrapper.get('[role=radiogroup][aria-label="Language you\'re practising"]')
    // It sits beside the heading, before the filters, so the list starts high on the page.
    expect(wrapper.get('.head').html()).toContain('Language you')
    expect(wrapper.html().indexOf('Language you')).toBeLessThan(wrapper.html().indexOf('role="search"'))
    expect(picker.get('[aria-checked=true]').text()).toContain('JavaScript')
    expect(href(wrapper, 'pair-sum')).toBe('/solve/pair-sum/javascript')

    await picker.get('[data-lang=typescript]').trigger('click')

    expect(href(wrapper, 'pair-sum')).toBe('/solve/pair-sum/typescript')
    expect(await getSetting('preferredLanguage')).toBe('typescript')
  })

  it('with every language shown, keeps challenges that lack yours, says so, and opens them in one they offer', async () => {
    const { wrapper } = await mountCatalogue('/?all=1')
    const lab = wrapper.get('[data-testid=challenge-top-spenders]')
    expect(lab.text()).toContain('C# only')
    expect(href(wrapper, 'top-spenders')).toBe('/solve/top-spenders/csharp')
  })

  it('filters by text and difficulty from the URL, with a way back from no results', async () => {
    const { wrapper, router } = await mountCatalogue('/?q=two%20sum')
    expect(titles(wrapper)).toEqual(['Pair sum'])

    await router.replace('/?difficulty=boss&all=1')
    await flushPromises()
    expect(titles(wrapper)).toEqual(['Top spenders'])

    await wrapper.get('[aria-label=Difficulty] [role=radio]:first-child').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.difficulty).toBeUndefined()

    await router.replace('/?q=zzz')
    await flushPromises()
    expect(wrapper.text()).toContain('No challenges match these filters.')
    await wrapper.get('.empty button').trigger('click')
    await flushPromises()
    expect(titles(wrapper)).toHaveLength(3) // Clear filters goes back to your language only
  })

  it('switches between list and card views and remembers the choice', async () => {
    const { wrapper } = await mountCatalogue('/?all=1')
    const page = () => wrapper.get('.catalogue-page')
    expect(page().attributes('data-layout')).toBe('list')

    await wrapper.get('[role=radio][aria-label="Card view"]').trigger('click')

    expect(page().attributes('data-layout')).toBe('cards')
    expect(titles(wrapper)).toEqual(['Add up', 'Pair sum', 'Edit distance', 'Top spenders'])
    expect(await getSetting('catalogueView')).toBe('cards')

    wrapper.unmount()
    const again = await mountCatalogue()
    expect(again.wrapper.get('.catalogue-page').attributes('data-layout')).toBe('cards')
  })

  it('shows progress in the language you practise', async () => {
    await submitForTest('pair-sum', 'javascript', 100)
    await submitForTest('edit-distance', 'javascript', 40)
    await submitForTest('add-up', 'csharp', 100)
    await submitForTest('top-spenders', 'csharp', 100)
    await setSetting('preferredLanguage', 'javascript')
    const { wrapper } = await mountCatalogue('/?all=1')
    expect(wrapper.get('[data-testid=status-pair-sum]').text()).toBe('Solved')
    expect(wrapper.get('[data-testid=status-edit-distance]').text()).toBe('3 of 5 tests failing')
    expect(wrapper.get('[data-testid=status-edit-distance]').attributes('title')).toBe('Your best run passed 2 of 5 tests')
    expect(wrapper.get('[data-testid=status-add-up]').text()).toBe('Not started')
    // Out of the challenges that offer JavaScript: a C#-only solve shows on its row but doesn't count.
    expect(wrapper.get('[data-testid=status-top-spenders]').text()).toBe('Solved')
    expect(wrapper.get('[data-testid=catalogue-summary]').text()).toContain('Solved in JavaScript1/3')

    await wrapper.get('.langbar [data-lang=csharp]').trigger('click')
    expect(wrapper.get('[data-testid=catalogue-summary]').text()).toContain('Solved in C#2/4')
  })

  it('shows how far you are through each level in the language you practise, whatever the filters show', async () => {
    await submitForTest('pair-sum', 'javascript', 100)
    await submitForTest('edit-distance', 'javascript', 40)
    await submitForTest('top-spenders', 'csharp', 100)
    await setSetting('preferredLanguage', 'javascript')
    const { wrapper, router } = await mountCatalogue('/?all=1')
    const level = (d: string) => wrapper.find(`[data-testid=level-progress-${d}]`)
    const heading = (d: string) => wrapper.get(`#group-${d}`).text()
    expect(heading('basics')).toBe('Basics 1/1 solved')
    expect(level('basics').attributes('title')).toBe('1 of 1 Basics challenges solved in JavaScript')
    // Nothing solved yet: the heading just says how many there are.
    expect(heading('medium')).toBe('Medium 1')
    expect(level('medium').exists()).toBe(false)
    // Boss has nothing in JavaScript, so there's no progress to show.
    expect(heading('boss')).toBe('Boss 1')

    await router.replace('/?status=unsolved')
    await flushPromises()
    expect(level('basics').exists()).toBe(false)
    expect(heading('medium')).toBe('Medium 1')

    await wrapper.get('.langbar [data-lang=csharp]').trigger('click')
    expect(level('boss').exists()).toBe(false) // solved, so filtered out
    await router.replace('/')
    await flushPromises()
    expect(level('boss').attributes('title')).toBe('1 of 1 Boss challenges solved in C#')
  })

  it('folds a finished level on the plain list, and opens it on request or when you search', async () => {
    await submitForTest('pair-sum', 'typescript', 100)
    await setSetting('preferredLanguage', 'typescript')
    const { wrapper, router } = await mountCatalogue()
    const list = () => wrapper.get('#list-basics')
    const toggle = () => wrapper.get('[data-testid=level-toggle-basics]')
    expect(list().isVisible()).toBe(false)
    expect(wrapper.get('[data-difficulty=basics]').classes()).toContain('folded') // so it can sit beside other folded levels
    expect(toggle().attributes('aria-expanded')).toBe('false')
    expect(toggle().text()).toBe('Basics 1/1 solved')
    // An unfinished level has no toggle.
    expect(wrapper.find('[data-testid=level-toggle-medium]').exists()).toBe(false)
    expect(wrapper.get('#list-medium').isVisible()).toBe(true)

    await toggle().trigger('click')
    expect(list().isVisible()).toBe(true)
    expect(toggle().attributes('aria-expanded')).toBe('true')
    await toggle().trigger('click')
    expect(list().isVisible()).toBe(false)

    // A search shows every match, finished level or not.
    await router.replace('/?q=pair')
    await flushPromises()
    expect(list().isVisible()).toBe(true)
    expect(wrapper.find('[data-testid=level-toggle-basics]').exists()).toBe(false)

    // In another language the level isn't finished.
    await router.replace('/')
    await flushPromises()
    await wrapper.get('.langbar [data-lang=csharp]').trigger('click')
    expect(list().isVisible()).toBe(true)
  })

  it('keeps the search, filters and scroll for Back to challenges', async () => {
    const { wrapper, router } = await mountCatalogue('/?q=pair&difficulty=basics')
    expect(catalogueLink.value).toBe('/?q=pair&difficulty=basics')
    scrollTo(0, 240)
    dispatchEvent(new Event('scroll'))
    await router.push('/solve/pair-sum/javascript')
    scrollTo(0, 0) // the router's scroll to the top of the next page
    dispatchEvent(new Event('scroll'))
    expect(catalogueLink.value).toBe('/?q=pair&difficulty=basics')
    wrapper.unmount()

    const back = await mountCatalogue(catalogueLink.value)
    expect(titles(back.wrapper)).toEqual(['Pair sum'])
    await vi.waitFor(() => expect(scrollY).toBe(240))
  })

  it('keeps the EF Core labs available without promoting the guided path', async () => {
    await setSetting('preferredLanguage', 'javascript')
    const { wrapper } = await mountCatalogue()
    expect(wrapper.find('[data-testid=path-ef-core]').exists()).toBe(false)
    await wrapper.get('.langbar [data-lang=csharp]').trigger('click')
    expect(wrapper.find('[data-testid=path-ef-core]').exists()).toBe(false)
    expect(href(wrapper, 'top-spenders')).toBe('/solve/top-spenders/csharp')
  })
  it('filters by progress and counts an untested draft in the right language', async () => {
    await saveDraft({ challengeId: 'add-up', revision: 1, language: 'javascript', source: 'draft', editedUtc: new Date().toISOString() })
    try {
      const { wrapper, router } = await mountCatalogue()
      expect(wrapper.get('[data-testid=status-add-up]').text()).toBe('In progress')
      const filter = wrapper.get('select[aria-label="Filter by progress"]')
      await filter.setValue('in-progress')
      await flushPromises()
      expect(router.currentRoute.value.query.status).toBe('in-progress')
      expect(titles(wrapper)).toContain('Add up')
      await filter.setValue('solved')
      await flushPromises()
      expect(titles(wrapper)).not.toContain('Add up')
      await filter.setValue('unsolved')
      await flushPromises()
      expect(titles(wrapper)).toContain('Add up')
    } finally {
      await deleteDraft(['add-up', 1, 'javascript'])
    }
  })

})
