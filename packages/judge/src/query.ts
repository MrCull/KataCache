/**
 * EF Core query labs (docs/brief/05-query-labs.md): reviewed models, the C#
 * that seeds and runs a learner's query, and how its report is judged.
 * Browser-safe (no Node APIs).
 *
 * A lab's learner method takes the model's DbContext and returns an
 * `IQueryable<Dto>`. For each case the harness:
 *   1. opens a fresh in-memory SQLite database and seeds the case's dataset
 *      (args[0]) in its own context;
 *   2. makes the connection read-only (`PRAGMA query_only`);
 *   3. calls the learner's method with a fresh context, captures every command
 *      while the returned query is materialised once, and reports
 *      `{ rows, provider, commands }`.
 * The judge then applies the brief's checks: Query contract (the provider is
 * EF Core's and exactly one SELECT ran) and Result (the rows, in order).
 * This guards against mistakes; it is not a security boundary.
 */

export const QUERY_MODELS = ['shop-v1', 'store-v1'] as const
export type QueryModelId = (typeof QUERY_MODELS)[number]

type Column = { name: string; type: 'int32' | 'int64' | 'string' }

/** A table as the learner meets it: the DbSet, its entity's columns, and its navigations. For showing the model. */
export type SchemaTable = {
  /** The DbSet on the context, e.g. Customers. Also the dataset key, in camelCase. */
  set: string
  entity: string
  columns: { name: string; type: string; key?: 'primary' | 'foreign'; references?: string; values?: readonly string[]; min?: number }[]
  navigations: { name: string; type: string }[]
}

/** A foreign key: many `from` rows point at one `to` row. */
export type SchemaRelation = { from: { set: string; column: string }; to: { set: string; column: string } }

type Model = {
  context: string
  /** The tables, in seeding and display order (a table comes after those it references), and their foreign keys. */
  schema: { tables: SchemaTable[]; relations: SchemaRelation[] }
  /** C# for the entities, the DTOs and the DbContext. Seeding is generated from `schema`. */
  source: string
  /** DTOs labs may return, with their columns in result order. */
  dtos: Record<string, Column[]>
}

const STATUSES = ['Pending', 'Paid', 'Cancelled']

const primary = (name = 'Id') => ({ name, type: 'int', key: 'primary' as const })
const foreign = (name: string, references: string) => ({ name, type: 'int', key: 'foreign' as const, references })

const MODELS: Record<QueryModelId, Model> = {
  'shop-v1': {
    context: 'ShopContext',
    schema: {
      tables: [
        {
          set: 'Customers',
          entity: 'Customer',
          columns: [primary(), { name: 'Name', type: 'string' }],
          navigations: [{ name: 'Orders', type: 'List<Order>' }],
        },
        {
          set: 'Orders',
          entity: 'Order',
          columns: [
            primary(),
            foreign('CustomerId', 'Customers.Id'),
            { name: 'Status', type: 'OrderStatus', values: STATUSES },
            { name: 'TotalPence', type: 'long' },
          ],
          navigations: [{ name: 'Customer', type: 'Customer' }],
        },
      ],
      relations: [{ from: { set: 'Orders', column: 'CustomerId' }, to: { set: 'Customers', column: 'Id' } }],
    },
    source: `public enum OrderStatus { Pending, Paid, Cancelled }

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public List<Order> Orders { get; set; } = new();
}

public class Order
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;
    public OrderStatus Status { get; set; }
    public long TotalPence { get; set; }
}

public class CustomerSpend
{
    public int CustomerId { get; set; }
    public long TotalPence { get; set; }
}

public class ShopContext(DbContextOptions<ShopContext> options) : DbContext(options)
{
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Order> Orders => Set<Order>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Customer>().Property(c => c.Id).ValueGeneratedNever();
        model.Entity<Customer>().Property(c => c.Name).IsRequired();
        model.Entity<Order>().Property(o => o.Id).ValueGeneratedNever();
        model.Entity<Order>().Property(o => o.Status).HasConversion<string>().IsRequired();
        model.Entity<Order>().HasOne(o => o.Customer).WithMany(c => c.Orders).HasForeignKey(o => o.CustomerId).IsRequired();
    }
}`,
    dtos: {
      CustomerSpend: [
        { name: 'CustomerId', type: 'int32' },
        { name: 'TotalPence', type: 'int64' },
      ],
    },
  },
  'store-v1': {
    context: 'StoreContext',
    schema: {
      tables: [
        {
          set: 'Customers',
          entity: 'Customer',
          columns: [primary(), { name: 'Name', type: 'string' }, { name: 'City', type: 'string' }],
          navigations: [{ name: 'Orders', type: 'List<Order>' }],
        },
        {
          set: 'Products',
          entity: 'Product',
          columns: [primary(), { name: 'Name', type: 'string' }, { name: 'Category', type: 'string' }, { name: 'PricePence', type: 'long' }],
          navigations: [{ name: 'Lines', type: 'List<OrderLine>' }],
        },
        {
          set: 'Orders',
          entity: 'Order',
          columns: [primary(), foreign('CustomerId', 'Customers.Id'), { name: 'Status', type: 'OrderStatus', values: STATUSES }],
          navigations: [
            { name: 'Customer', type: 'Customer' },
            { name: 'Lines', type: 'List<OrderLine>' },
          ],
        },
        {
          set: 'OrderLines',
          entity: 'OrderLine',
          columns: [
            primary(),
            foreign('OrderId', 'Orders.Id'),
            foreign('ProductId', 'Products.Id'),
            { name: 'Quantity', type: 'int', min: 1 },
            { name: 'UnitPricePence', type: 'long' },
          ],
          navigations: [
            { name: 'Order', type: 'Order' },
            { name: 'Product', type: 'Product' },
          ],
        },
      ],
      relations: [
        { from: { set: 'Orders', column: 'CustomerId' }, to: { set: 'Customers', column: 'Id' } },
        { from: { set: 'OrderLines', column: 'OrderId' }, to: { set: 'Orders', column: 'Id' } },
        { from: { set: 'OrderLines', column: 'ProductId' }, to: { set: 'Products', column: 'Id' } },
      ],
    },
    source: `public enum OrderStatus { Pending, Paid, Cancelled }

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string City { get; set; } = "";
    public List<Order> Orders { get; set; } = new();
}

public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Category { get; set; } = "";
    public long PricePence { get; set; }
    public List<OrderLine> Lines { get; set; } = new();
}

public class Order
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;
    public OrderStatus Status { get; set; }
    public List<OrderLine> Lines { get; set; } = new();
}

public class OrderLine
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public int Quantity { get; set; }
    public long UnitPricePence { get; set; }
}

public class CustomerSummary { public int Id { get; set; } public string Name { get; set; } = ""; }
public class ProductRow { public int Id { get; set; } public string Name { get; set; } = ""; public long PricePence { get; set; } }
public class LineSummary { public int OrderId { get; set; } public string ProductName { get; set; } = ""; public int Quantity { get; set; } }
public class CategoryRevenue { public string Category { get; set; } = ""; public long RevenuePence { get; set; } }
public class OrderTotal { public int OrderId { get; set; } public string CustomerName { get; set; } = ""; public long TotalPence { get; set; } }
public class CategoryBestSeller { public string Category { get; set; } = ""; public string ProductName { get; set; } = ""; public int UnitsSold { get; set; } }
public class CustomerReportRow { public int CustomerId { get; set; } public string Name { get; set; } = ""; public int PaidOrders { get; set; } public long SpentPence { get; set; } public long LargestOrderPence { get; set; } }

public class CustomerOrderCount { public int Id { get; set; } public string Name { get; set; } = ""; public int Orders { get; set; } }

public class StoreContext(DbContextOptions<StoreContext> options) : DbContext(options)
{
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderLine> OrderLines => Set<OrderLine>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Customer>().Property(c => c.Id).ValueGeneratedNever();
        model.Entity<Product>().Property(p => p.Id).ValueGeneratedNever();
        model.Entity<Order>().Property(o => o.Id).ValueGeneratedNever();
        model.Entity<OrderLine>().Property(l => l.Id).ValueGeneratedNever();
        model.Entity<Order>().Property(o => o.Status).HasConversion<string>().IsRequired();
        model.Entity<Order>().HasOne(o => o.Customer).WithMany(c => c.Orders).HasForeignKey(o => o.CustomerId).IsRequired();
        model.Entity<OrderLine>().HasOne(l => l.Order).WithMany(o => o.Lines).HasForeignKey(l => l.OrderId).IsRequired();
        model.Entity<OrderLine>().HasOne(l => l.Product).WithMany(p => p.Lines).HasForeignKey(l => l.ProductId).IsRequired();
    }
}`,
    dtos: {
      CustomerSummary: [
        { name: 'Id', type: 'int32' },
        { name: 'Name', type: 'string' },
      ],
      ProductRow: [
        { name: 'Id', type: 'int32' },
        { name: 'Name', type: 'string' },
        { name: 'PricePence', type: 'int64' },
      ],
      LineSummary: [
        { name: 'OrderId', type: 'int32' },
        { name: 'ProductName', type: 'string' },
        { name: 'Quantity', type: 'int32' },
      ],
      CategoryRevenue: [
        { name: 'Category', type: 'string' },
        { name: 'RevenuePence', type: 'int64' },
      ],
      OrderTotal: [
        { name: 'OrderId', type: 'int32' },
        { name: 'CustomerName', type: 'string' },
        { name: 'TotalPence', type: 'int64' },
      ],
      CategoryBestSeller: [
        { name: 'Category', type: 'string' },
        { name: 'ProductName', type: 'string' },
        { name: 'UnitsSold', type: 'int32' },
      ],
      CustomerReportRow: [
        { name: 'CustomerId', type: 'int32' },
        { name: 'Name', type: 'string' },
        { name: 'PaidOrders', type: 'int32' },
        { name: 'SpentPence', type: 'int64' },
        { name: 'LargestOrderPence', type: 'int64' },
      ],
      CustomerOrderCount: [
        { name: 'Id', type: 'int32' },
        { name: 'Name', type: 'string' },
        { name: 'Orders', type: 'int32' },
      ],
    },
  },
}

type Rec = Record<string, unknown>
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const INT32_MAX = 2 ** 31 - 1

/** Whether `v` fits a schema column: keys are positive, numbers non-negative (or at least `min`), text non-empty. */
function fits(column: SchemaTable['columns'][number], v: unknown): boolean {
  if (column.values) return typeof v === 'string' && column.values.includes(v)
  if (column.type === 'string') return typeof v === 'string' && v.trim() !== ''
  const min = column.key ? 1 : (column.min ?? 0)
  const max = column.type === 'int' ? INT32_MAX : Number.MAX_SAFE_INTEGER
  return Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max
}

/**
 * Checks a dataset against a model's schema: every table present, rows with
 * exactly the table's columns, unique primary keys, and foreign keys that
 * point at a row. Returns null when valid, otherwise the first problem.
 */
export function validateDataset(model: QueryModelId, dataset: unknown, path: string): string | null {
  const { tables } = MODELS[model].schema
  if (!isRec(dataset)) return `${path}: expected a dataset object`
  const sets = new Map(tables.map((t) => [jsonKey(t.set), t]))
  const extra = Object.keys(dataset).find((k) => !sets.has(k))
  if (extra) return `${path}.${extra}: is not a known table`
  const keys = new Map<string, Set<number>>()
  for (const t of tables) {
    const name = jsonKey(t.set)
    const rows = dataset[name]
    if (!Array.isArray(rows)) return `${path}.${name}: expected an array`
    const ids = new Set<number>()
    for (const [i, row] of rows.entries()) {
      const at = `${path}.${name}[${i}]`
      if (!isRec(row)) return `${at}: expected an object`
      for (const k of Object.keys(row)) if (!t.columns.some((c) => jsonKey(c.name) === k)) return `${at}.${k}: is not a known column`
      for (const c of t.columns) {
        const v = row[jsonKey(c.name)]
        if (!fits(c, v)) return `${at}.${jsonKey(c.name)}: is missing or invalid`
        if (c.key === 'primary') {
          if (ids.has(v as number)) return `${at}.${jsonKey(c.name)}: ${String(v)} is duplicated`
          ids.add(v as number)
        }
        if (c.key === 'foreign') {
          const [set] = c.references!.split('.')
          if (!keys.get(set!)?.has(v as number)) return `${at}.${jsonKey(c.name)}: no row in ${set} has id ${String(v)}`
        }
      }
    }
    keys.set(t.set, ids)
  }
  return null
}

/** C# for `Seed(db, data)`: adds every row of the dataset, table by table, in schema order. */
function seedSource(model: Model): string {
  const read = (c: SchemaTable['columns'][number], row: string) => {
    const get = `${row}.GetProperty("${jsonKey(c.name)}")`
    if (c.values) return `Enum.Parse<${c.type}>(${get}.GetString()!)`
    return c.type === 'string' ? `${get}.GetString()!` : c.type === 'long' ? `${get}.GetInt64()` : `${get}.GetInt32()`
  }
  return model.schema.tables
    .map((t) => {
      const fields = t.columns.map((c) => `${c.name} = ${read(c, 'r')}`).join(', ')
      return `foreach (var r in data.GetProperty("${jsonKey(t.set)}").EnumerateArray())
            db.${t.set}.Add(new ${t.entity} { ${fields} });`
    })
    .join('\n        ')
}

export function queryModel(id: QueryModelId) {
  return MODELS[id]
}

/** The JSON key for a column or table: camelCase, as in datasets and result rows. */
export const jsonKey = (name: string) => name.charAt(0).toLowerCase() + name.slice(1)
const key = jsonKey

/** The C# type a DTO column has, as the learner writes it. */
const CS_TYPES: Record<Column['type'], string> = { int32: 'int', int64: 'long', string: 'string' }

/** The result type's columns, in order, with their C# types. */
export function queryDtoColumns(model: QueryModelId, dto: string): { name: string; type: string }[] {
  return (MODELS[model].dtos[dto] ?? []).map((c) => ({ name: c.name, type: CS_TYPES[c.type] }))
}

/** Returns null when `rows` is a valid result for the DTO, otherwise the first problem. */
export function checkRows(model: QueryModelId, dto: string, rows: unknown, path = '$'): string | null {
  const columns = MODELS[model].dtos[dto]
  if (!columns) return `${path}: ${dto} is not a result type of ${model}`
  if (!Array.isArray(rows)) return `${path}: expected an array of rows`
  for (const [i, row] of rows.entries()) {
    const at = `${path}[${i}]`
    if (!isRec(row)) return `${at}: expected a row object`
    if (Object.keys(row).length !== columns.length) return `${at}: expected exactly ${columns.map((c) => key(c.name)).join(', ')}`
    for (const c of columns) {
      const v = row[key(c.name)]
      const ok = c.type === 'string' ? typeof v === 'string' : c.type === 'int32' ? Number.isInteger(v) && Math.abs(v as number) <= 2 ** 31 : Number.isSafeInteger(v)
      if (!ok) return `${at}.${key(c.name)}: expected ${c.type}`
    }
  }
  return null
}

/** The usings the model, seeding and runner need. Learner code doesn't see them. */
export const QUERY_USINGS = [
  'System',
  'System.Collections.Generic',
  'System.Data.Common',
  'System.Linq',
  'System.Text.Json',
  'System.Text.Json.Nodes',
  'Microsoft.Data.Sqlite',
  'Microsoft.EntityFrameworkCore',
  'Microsoft.EntityFrameworkCore.Diagnostics',
]

/**
 * C# for the model plus `__QueryLab.Run(data, solve)`, which seeds, runs and
 * reports one case as `{ rows, provider, commands }` JSON. Shared by the browser
 * harness and the CI reference check.
 */
export function queryLabSource(model: QueryModelId, dto: string): string {
  const m = MODELS[model]
  const columns = m.dtos[dto]!
  const row = columns.map((c) => `["${key(c.name)}"] = r.${c.name}`).join(', ')
  return `${m.source}

public class __CommandCapture : DbCommandInterceptor
{
    public bool On;
    public readonly List<string> Commands = new();
    void Add(DbCommand command) { if (On) Commands.Add(command.CommandText); }
    public override InterceptionResult<DbDataReader> ReaderExecuting(DbCommand c, CommandEventData e, InterceptionResult<DbDataReader> r) { Add(c); return r; }
    public override InterceptionResult<int> NonQueryExecuting(DbCommand c, CommandEventData e, InterceptionResult<int> r) { Add(c); return r; }
    public override InterceptionResult<object> ScalarExecuting(DbCommand c, CommandEventData e, InterceptionResult<object> r) { Add(c); return r; }
}

public static class __QueryLab
{
    static void Seed(${m.context} db, JsonElement data)
    {
        ${seedSource(m)}
    }

    // IEnumerable, so list labs (whose methods return a List) share this; a query's provider tells the two apart.
    public static string Run(JsonElement data, Func<${m.context}, IEnumerable<${dto}>> solve)
    {
        using var connection = new SqliteConnection("Data Source=:memory:");
        connection.Open();
        var capture = new __CommandCapture();
        var options = new DbContextOptionsBuilder<${m.context}>().UseSqlite(connection).AddInterceptors(capture).Options;
        using (var seed = new ${m.context}(options))
        {
            seed.Database.EnsureCreated();
            Seed(seed, data);
            seed.SaveChanges();
        }
        using (var readOnly = connection.CreateCommand())
        {
            readOnly.CommandText = "PRAGMA query_only = 1";
            readOnly.ExecuteNonQuery();
        }
        using var db = new ${m.context}(options);
        capture.On = true;
        var query = solve(db) ?? throw new InvalidOperationException("The method returned null instead of a query.");
        var rows = new JsonArray();
        foreach (var r in query) rows.Add(new JsonObject { ${row} });
        capture.On = false;
        var commands = new JsonArray();
        foreach (var c in capture.Commands) commands.Add(c);
        var provider = query is IQueryable q ? q.Provider.GetType().FullName : "list";
        return new JsonObject { ["rows"] = rows, ["provider"] = provider, ["commands"] = commands }.ToJsonString();
    }
}`
}

const EF_PROVIDER = 'Microsoft.EntityFrameworkCore.Query.Internal.EntityQueryProvider'

export type QueryReport = { rows: unknown[]; provider: string; commands: string[] }

/** Checks the shape of what the harness reported. Returns the report, or a problem. */
export function parseQueryReport(value: unknown): QueryReport | string {
  if (!isRec(value) || !Array.isArray(value.rows) || typeof value.provider !== 'string' || !Array.isArray(value.commands))
    return 'the query lab harness returned an unexpected shape'
  if (!value.commands.every((c) => typeof c === 'string')) return 'the query lab harness returned an unexpected shape'
  return { rows: value.rows, provider: value.provider, commands: value.commands as string[] }
}

/**
 * The Query contract check: null when materialising the result ran exactly one
 * SELECT and, for a query lab, the learner returned EF Core's own query;
 * otherwise why not. A list lab (`returnsList`) returns a List, so it may load
 * data itself, but still in one command: that's how it catches N+1.
 */
export function queryContractProblem(report: QueryReport, returnsList = false): string | null {
  if (!returnsList && report.provider !== EF_PROVIDER)
    return 'Query contract: the method must return the EF Core query itself. This one runs in memory, so something such as ToList() or AsEnumerable() loaded the data before the query was finished.'
  if (report.commands.length > 1)
    return `Query contract: expected exactly one SQL command, but ${report.commands.length} ran.${returnsList ? " A query inside a loop runs once for every row: that's the N+1 problem." : ''}`
  if (report.commands.length === 0) return 'Query contract: expected exactly one SQL command, but none ran.'
  if (!/^\s*SELECT\b/i.test(report.commands[0]!)) return 'Query contract: the one SQL command must be a SELECT.'
  return null
}

/** How a C# type is stored in SQLite, as EF Core's SQLite provider creates it. */
export const SQL_TYPES: Record<string, string> = { int: 'INTEGER', long: 'INTEGER', string: 'TEXT' }

/** A schema column's SQLite type, as the Data tab shows it to SQL learners. */
export const sqlType = (column: SchemaTable['columns'][number]): string => (column.values ? 'TEXT' : SQL_TYPES[column.type]!)

const sqlName = (name: string) => `"${name}"`

/**
 * The model as SQL learners meet it: the same tables and columns EF Core creates
 * (tables named after the DbSets, columns after the properties, enums as text),
 * and how each dataset key seeds them. Shared by the runner and `challenge:check`.
 */
export function sqlSetup(model: QueryModelId): { schema: string; tables: { table: string; key: string; columns: { column: string; key: string }[] }[] } {
  const { tables } = MODELS[model].schema
  const schema = tables
    .map((t) => {
      const columns = t.columns.map((c) => {
        const type = sqlType(c)
        const references = c.references?.split('.')
        return `  ${sqlName(c.name)} ${type} NOT NULL${c.key === 'primary' ? ' PRIMARY KEY' : ''}${references ? ` REFERENCES ${sqlName(references[0]!)} (${sqlName(references[1]!)})` : ''}`
      })
      return `CREATE TABLE ${sqlName(t.set)} (\n${columns.join(',\n')}\n);`
    })
    .join('\n')
  return {
    schema,
    tables: tables.map((t) => ({ table: t.set, key: jsonKey(t.set), columns: t.columns.map((c) => ({ column: c.name, key: jsonKey(c.name) })) })),
  }
}

/** What the SQL worker reports for one case: every statement the learner wrote, and the columns and rows of the one that ran. */
export type SqlLabReport = { columns: string[]; rows: unknown[][]; statements: string[] }

/** True when a report came from the SQL worker rather than the C# harness. */
export const isSqlLabReport = (v: unknown): v is Rec => isRec(v) && Object.hasOwn(v, 'statements')

/** Checks the shape of what the SQL worker reported. Returns the report, or a problem. */
export function parseSqlReport(value: unknown): SqlLabReport | string {
  const bad = 'the SQL runner returned an unexpected shape'
  if (!isSqlLabReport(value) || !Array.isArray(value.columns) || !Array.isArray(value.rows) || !Array.isArray(value.statements)) return bad
  if (!value.columns.every((c) => typeof c === 'string') || !value.statements.every((s) => typeof s === 'string')) return bad
  if (!value.rows.every((r) => Array.isArray(r) && r.length === (value.columns as unknown[]).length)) return bad
  return { columns: value.columns as string[], rows: value.rows as unknown[][], statements: value.statements as string[] }
}

/** The SQL contract: exactly one statement, and it reads rows. Null when met, otherwise why not. */
export function sqlContractProblem(statements: string[]): string | null {
  if (statements.length === 0) return 'Query contract: write one SELECT. There is no SQL statement to run yet.'
  if (statements.length > 1)
    return `Query contract: write exactly one SQL statement, but there are ${statements.length}. Each semicolon ends a statement, so join them into one SELECT.`
  const first = statements[0]!.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ').trimStart()
  if (!/^(SELECT|WITH)\b/i.test(first)) return 'Query contract: the statement must be a SELECT (or a WITH … SELECT).'
  return null
}

const SQL_KIND: Record<Column['type'], string> = { int32: 'a whole number', int64: 'a whole number', string: 'text' }

/**
 * Maps the SQL rows onto the result type's columns, by position: names don't
 * matter, so `COUNT(*)` needs no alias. Returns the rows as the judge compares
 * them (camelCase keys), or a problem and the rows keyed by the learner's columns.
 */
export function sqlRows(model: QueryModelId, dto: string, report: SqlLabReport): { rows: Rec[] } | { problem: string; rows: Rec[] } {
  const columns = MODELS[model].dtos[dto]!
  const raw = report.rows.map((r) => Object.fromEntries(report.columns.map((c, i) => [c, r[i]])))
  const names = (list: string[]) => list.join(', ')
  if (report.columns.length !== columns.length) {
    const expected = columns.map((c) => c.name)
    return {
      problem: `Result: expected ${columns.length} ${columns.length === 1 ? 'column' : 'columns'} (${names(expected)}), in that order, but the query returned ${report.columns.length} (${names(report.columns)}).`,
      rows: raw,
    }
  }
  for (const [i, row] of report.rows.entries()) {
    for (const [j, c] of columns.entries()) {
      const v = row[j]
      const ok = c.type === 'string' ? typeof v === 'string' : c.type === 'int32' ? Number.isInteger(v) && Math.abs(v as number) <= 2 ** 31 : Number.isSafeInteger(v)
      if (!ok)
        return {
          problem: `Result: row ${i + 1}, column ${j + 1} (${c.name}) should be ${SQL_KIND[c.type]}, but it is ${v === null ? 'NULL' : JSON.stringify(v)}.`,
          rows: raw,
        }
    }
  }
  return { rows: report.rows.map((r) => Object.fromEntries(columns.map((c, j) => [key(c.name), r[j]]))) }
}
