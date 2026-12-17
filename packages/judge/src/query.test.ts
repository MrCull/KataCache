import { describe, expect, it } from 'vitest'
import { codecsFor, entryParameters, validateCases, validateMeta, type ChallengeMeta, type QueryEntry, type TestCase } from './challenge.ts'
import { csharpHarness, csharpNeedsEfCore } from './csharp.ts'
import { queryLabSource, validateDataset } from './query.ts'
import { judgeSuite } from './judge.ts'
import { starterFor } from './starters.ts'

const lab: ChallengeMeta = {
  schemaVersion: 1,
  id: 'highest-spending-customers',
  revision: 1,
  track: 'query-labs',
  title: 'Highest spending customers',
  summary: 'Top three by paid spend.',
  aliases: [],
  difficulty: 'medium',
  topics: ['ef-core'],
  languages: ['csharp'],
  entry: { kind: 'query', name: 'highestSpenders', model: 'shop-v1', returns: 'CustomerSpend', startFrom: 'Customers' },
  comparison: { kind: 'exact' },
  provenance: { kind: 'original', licence: 'MIT' },
}

const dataset = {
  customers: [
    { id: 1, name: 'Ada' },
    { id: 2, name: 'Bea' },
  ],
  orders: [
    { id: 1, customerId: 1, status: 'Paid', totalPence: 500 },
    { id: 2, customerId: 2, status: 'Cancelled', totalPence: 900 },
  ],
}
const rows = [{ customerId: 1, totalPence: 500 }]
const cases: TestCase[] = [
  ...['a', 'b'].map((id) => ({ id, group: 'example' as const, args: [dataset], expected: rows })),
  ...Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, group: 'submit' as const, args: [dataset], expected: rows })),
]

const SQL = 'SELECT "o"."CustomerId", SUM("o"."TotalPence") FROM "Orders" AS "o" GROUP BY "o"."CustomerId" LIMIT @p'
const EF = 'Microsoft.EntityFrameworkCore.Query.Internal.EntityQueryProvider'
const judgeOne = (value: unknown) =>
  judgeSuite(lab, cases.slice(0, 1), [{ caseId: 'a', outcome: 'returned', value, stdout: '', durationMs: 1 }]).cases[0]!

describe('query lab metadata', () => {
  it('accepts a C#-only lab on the query-labs track', () => {
    expect(validateMeta(lab, 'highest-spending-customers').problems).toEqual([])
  })
  it('rejects other languages, tracks, models and DTOs', () => {
    const problems = (patch: object) => validateMeta({ ...lab, ...patch }).problems.map((p) => p.path)
    expect(problems({ languages: ['csharp', 'javascript'] })).toContain('$.languages')
    expect(problems({ track: 'algorithms' })).toContain('$.track')
    expect(problems({ entry: { ...lab.entry, model: 'shop-v9' } })).toContain('$.entry.model')
    expect(problems({ entry: { ...lab.entry, returns: 'Order' } })).toContain('$.entry.returns')
    expect(problems({ entry: { ...lab.entry, parameters: [] } })).toContain('$.entry.parameters')
  })
  it('keeps function challenges off the query-labs track', () => {
    const fn = { ...lab, languages: ['csharp'], entry: { kind: 'function', name: 'f', parameters: [], returns: 'int32' } }
    expect(validateMeta(fn).problems.map((p) => p.path)).toContain('$.track')
  })
})

describe('query lab cases', () => {
  it('accepts valid datasets and rows', () => {
    expect(validateCases(cases, lab).problems).toEqual([])
  })
  it.each([
    ['an unknown status', { ...dataset, orders: [{ ...dataset.orders[0], status: 'Refunded' }] }, '$[0].args[0].orders[0].status'],
    ['an order for a missing customer', { ...dataset, orders: [{ ...dataset.orders[0], customerId: 9 }] }, '$[0].args[0].orders[0].customerId'],
    ['a duplicated customer id', { ...dataset, customers: [dataset.customers[0], dataset.customers[0]] }, '$[0].args[0].customers[1].id'],
    ['an unknown table', { ...dataset, refunds: [] }, '$[0].args[0].refunds'],
  ])('rejects %s', (_label, bad, path) => {
    const problems = validateCases([{ ...cases[0]!, args: [bad] }, ...cases.slice(1)], lab).problems
    expect(problems.map((p) => p.path)).toContain(path)
  })
  it('rejects rows that do not match the DTO', () => {
    const problems = validateCases([{ ...cases[0]!, expected: [{ customerId: 1 }] }, ...cases.slice(1)], lab).problems
    expect(problems.map((p) => p.path)).toContain('$[0].expected[0]')
  })
})

describe('query lab judging', () => {
  it('passes the right rows from one EF Core SELECT, and shows the SQL', () => {
    const verdict = judgeOne({ rows, provider: EF, commands: [SQL] })
    expect(verdict.verdict).toBe('passed')
    expect(verdict.sql).toEqual([SQL])
    expect(verdict.detail).toBeUndefined()
  })
  it('fails the Result check on wrong rows', () => {
    const verdict = judgeOne({ rows: [], provider: EF, commands: [SQL] })
    expect(verdict).toMatchObject({ verdict: 'wrong-answer', actual: [], sql: [SQL] })
    expect(verdict.detail).toMatch(/^Result:/)
  })
  it('fails the Query contract when the query ran in memory, even with the right rows', () => {
    const verdict = judgeOne({ rows, provider: 'System.Linq.EnumerableQuery`1', commands: ['SELECT * FROM "Orders"'] })
    expect(verdict.verdict).toBe('wrong-answer')
    expect(verdict.detail).toMatch(/^Query contract: .*in memory/)
  })
  it('fails the Query contract on more than one command, or on none', () => {
    expect(judgeOne({ rows, provider: EF, commands: [SQL, SQL] }).detail).toMatch(/2 ran/)
    expect(judgeOne({ rows, provider: EF, commands: [] }).detail).toMatch(/none ran/)
  })
  it('lets a list lab return a list, but still fails more than one command and names N+1', () => {
    const listLab = { ...lab, entry: { ...(lab.entry as QueryEntry), returnsList: true as const } }
    const judge = (value: unknown) =>
      judgeSuite(listLab, cases.slice(0, 1), [{ caseId: 'a', outcome: 'returned', value, stdout: '', durationMs: 1 }]).cases[0]!
    expect(judge({ rows, provider: 'list', commands: [SQL] }).verdict).toBe('passed')
    const nPlusOne = judge({ rows, provider: 'list', commands: [SQL, SQL, SQL] })
    expect(nPlusOne.verdict).toBe('wrong-answer')
    expect(nPlusOne.detail).toBe("Query contract: expected exactly one SQL command, but 3 ran. A query inside a loop runs once for every row: that's the N+1 problem.")
    // A query lab still insists on the query itself, and doesn't guess at N+1.
    expect(judgeOne({ rows, provider: 'list', commands: [SQL] }).detail).toMatch(/in memory/)
    expect(judgeOne({ rows, provider: EF, commands: [SQL, SQL] }).detail).not.toMatch(/N\+1/)
  })
  it('reports an unexpected report shape as invalid output', () => {
    expect(judgeOne(rows).verdict).toBe('invalid-output')
    expect(judgeOne({ rows: [{ customerId: 'one', totalPence: 1 }], provider: EF, commands: [SQL] }).verdict).toBe('invalid-output')
  })
})

/** The lab, starting its starter from this set. */
const from = (startFrom: string | null): ChallengeMeta => ({ ...lab, entry: { ...(lab.entry as QueryEntry), startFrom } })

describe('query lab C#', () => {
  it('passes one dataset, as JSON', () => {
    expect(codecsFor(lab)).toEqual({ params: ['json'], returns: 'json' })
    expect(entryParameters(lab)).toEqual([{ name: 'dataset', type: 'shop-v1' }])
  })
  it('starts the learner with an IQueryable method over the set the brief names, which already runs and shows how to build a row', () => {
    expect(starterFor(lab, 'csharp')).toBe(
      'using System;\nusing System.Linq;\n\npublic IQueryable<CustomerSpend> HighestSpenders(\n    ShopContext db)\n{\n    // Your code here\n    return db.Customers\n        .Select(row => new CustomerSpend\n        {\n            CustomerId = 0,\n            TotalPence = 0,\n        });\n}\n',
    )
    expect(starterFor(lab, 'csharp', 'arrow')).toBe(
      'using System;\nusing System.Linq;\n\npublic IQueryable<CustomerSpend> HighestSpenders(\n    ShopContext db) =>\n    db.Customers\n        .Select(row => new CustomerSpend\n        {\n            CustomerId = 0,\n            TotalPence = 0,\n        }); // Your code here\n',
    )
    expect(starterFor(from('Orders'), 'csharp')).toContain('return db.Orders\n')
  })
  it('lists the sets to choose from when choosing the source is part of the exercise', () => {
    const choose = from(null)
    expect(starterFor(choose, 'csharp')).toBe(
      'using System;\nusing System.Linq;\n\n// Choose the set to start from: db.Customers or db.Orders.\n// Then build each row: .Select(row => new CustomerSpend\n// {\n//     CustomerId = 0,\n//     TotalPence = 0,\n// })\npublic IQueryable<CustomerSpend> HighestSpenders(\n    ShopContext db)\n{\n    // Your code here\n    throw new NotImplementedException();\n}\n',
    )
    expect(starterFor(choose, 'csharp', 'arrow')).toContain('    ShopContext db) =>\n    throw new NotImplementedException(); // Your code here\n')
  })
  it('starts a list lab with a List method that ends with ToList()', () => {
    const listLab = { ...lab, entry: { ...(lab.entry as QueryEntry), returnsList: true as const } }
    expect(starterFor(listLab, 'csharp')).toBe(
      'using System;\nusing System.Collections.Generic;\nusing System.Linq;\n\npublic List<CustomerSpend> HighestSpenders(\n    ShopContext db)\n{\n    // Your code here\n    return db.Customers\n        .Select(row => new CustomerSpend\n        {\n            CustomerId = 0,\n            TotalPence = 0,\n        })\n        .ToList();\n}\n',
    )
    expect(validateMeta(listLab).problems).toEqual([])
    expect(validateMeta({ ...lab, entry: { ...lab.entry, returnsList: false } }).problems.map((p) => p.path)).toEqual(['$.entry.returnsList'])
  })
  it('accepts only one of the model’s sets, or null, as the set to start from', () => {
    const problems = (entry: object) => validateMeta({ ...lab, entry: { ...lab.entry, ...entry } }).problems.map((p) => p.path)
    expect(problems({ startFrom: 'Products' })).toEqual(['$.entry.startFrom'])
    expect(problems({ startFrom: undefined })).toEqual(['$.entry.startFrom'])
    expect(problems({ startFrom: null })).toEqual([])
  })
  it('builds a harness that seeds, makes the database read-only and calls the learner', () => {
    const harness = csharpHarness(lab)
    expect(harness).toContain('class ShopContext')
    expect(harness).toContain('PRAGMA query_only = 1')
    expect(harness).toContain('new Learner.Solution().HighestSpenders(db)')
    expect(csharpNeedsEfCore(lab)).toBe(true)
  })
})

describe('store-v1 datasets', () => {
  const store = () => ({
    customers: [{ id: 1, name: 'Ada', city: 'Bath' }],
    products: [{ id: 1, name: 'Atlas', category: 'Books', pricePence: 500 }],
    orders: [{ id: 1, customerId: 1, status: 'Paid' }],
    orderLines: [{ id: 1, orderId: 1, productId: 1, quantity: 2, unitPricePence: 450 }],
  })
  const check = (edit: (d: ReturnType<typeof store>) => void) => {
    const d = store()
    edit(d)
    return validateDataset('store-v1', d, '$')
  }
  it('accepts a valid store, and an empty one', () => {
    expect(check(() => {})).toBeNull()
    expect(validateDataset('store-v1', { customers: [], products: [], orders: [], orderLines: [] }, '$')).toBeNull()
  })
  it('rejects missing tables, unknown tables and unknown columns', () => {
    expect(validateDataset('store-v1', { customers: [] }, '$')).toBe('$.products: expected an array')
    expect(check((d) => Object.assign(d, { shelves: [] }))).toBe('$.shelves: is not a known table')
    expect(check((d) => Object.assign(d.customers[0]!, { age: 3 }))).toBe('$.customers[0].age: is not a known column')
  })
  it('rejects bad values: statuses, quantities below one, empty names', () => {
    expect(check((d) => (d.orders[0]!.status = 'Lost'))).toBe('$.orders[0].status: is missing or invalid')
    expect(check((d) => (d.orderLines[0]!.quantity = 0))).toBe('$.orderLines[0].quantity: is missing or invalid')
    expect(check((d) => (d.products[0]!.name = ''))).toBe('$.products[0].name: is missing or invalid')
  })
  it('rejects duplicate keys and foreign keys with no row', () => {
    expect(check((d) => d.customers.push({ id: 1, name: 'Bea', city: 'York' }))).toBe('$.customers[1].id: 1 is duplicated')
    expect(check((d) => (d.orderLines[0]!.productId = 9))).toBe('$.orderLines[0].productId: no row in Products has id 9')
  })
  it('seeds every table in the harness', () => {
    const source = queryLabSource('store-v1', 'CategoryRevenue')
    for (const set of ['Customers', 'Products', 'Orders', 'OrderLines']) expect(source).toContain(`db.${set}.Add(`)
    expect(source).toContain('Enum.Parse<OrderStatus>')
  })
})
