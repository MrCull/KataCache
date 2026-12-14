// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { realChallenge } from '../../test/harness.ts'
import QueryData from './QueryData.vue'

describe('query lab data', () => {
  it('shows the tables, how they join, and each example as rows', async () => {
    const { pack } = await realChallenge('query-labs', 'highest-spending-customers')
    if (pack.meta.entry.kind !== 'query') throw new Error('Not a query lab')
    const w = mount(QueryData, { props: { entry: pack.meta.entry, examples: pack.cases.filter((c) => c.group === 'example') } })

    const schema = w.get('[data-testid=schema]')
    expect(schema.get('section[aria-label="Table Customers"]').text()).toContain('Id')
    expect(schema.get('section[aria-label="Table Orders"]').text()).toContain('CustomerId')
    expect(schema.get('.key.foreign').attributes('title')).toBe('Foreign key → Customers.Id')
    expect(schema.text()).toContain('IQueryable<CustomerSpend>')

    const customers = () => w.findAll('table').find((t) => t.text().includes('db.Customers'))!
    expect(customers().text()).toContain('Dev')
    await w.get('[data-testid=example-tie-at-the-cutoff]').trigger('click')
    expect(w.get('[data-testid=example-tie-at-the-cutoff]').attributes('aria-selected')).toBe('true')
    expect(customers().text()).toContain('Eli')
    expect(w.findAll('table').at(-1)!.text()).toContain('3000')
  })
})
