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

export const QUERY_MODELS = ['shop-v1'] as const
export type QueryModelId = (typeof QUERY_MODELS)[number]

type Column = { name: string; type: 'int32' | 'int64' | 'string' }

/** A table as the learner meets it: the DbSet, its entity's columns, and its navigations. For showing the model. */
export type SchemaTable = {
  /** The DbSet on the context, e.g. Customers. Also the dataset key, in camelCase. */
  set: string
  entity: string
  columns: { name: string; type: string; key?: 'primary' | 'foreign'; references?: string; values?: readonly string[] }[]
  navigations: { name: string; type: string }[]
}

/** A foreign key: many `from` rows point at one `to` row. */
export type SchemaRelation = { from: { set: string; column: string }; to: { set: string; column: string } }

type Model = {
  context: string
  schema: { tables: SchemaTable[]; relations: SchemaRelation[] }
  /** C# for the entities and the DbContext. */
  source: string
  /** C# body of `static void Seed(<context> db, JsonElement data)`. */
  seed: string
  /** DTOs labs may return, with their columns in result order. */
  dtos: Record<string, Column[]>
  /** Returns null for a valid dataset, otherwise the first problem. */
  validate(dataset: unknown, path: string): string | null
}

const SHOP_STATUSES = ['Pending', 'Paid', 'Cancelled']

const MODELS: Record<QueryModelId, Model> = {
  'shop-v1': {
    context: 'ShopContext',
    schema: {
      tables: [
        {
          set: 'Customers',
          entity: 'Customer',
          columns: [
            { name: 'Id', type: 'int', key: 'primary' },
            { name: 'Name', type: 'string' },
          ],
          navigations: [{ name: 'Orders', type: 'List<Order>' }],
        },
        {
          set: 'Orders',
          entity: 'Order',
          columns: [
            { name: 'Id', type: 'int', key: 'primary' },
            { name: 'CustomerId', type: 'int', key: 'foreign', references: 'Customers.Id' },
            { name: 'Status', type: 'OrderStatus', values: SHOP_STATUSES },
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
    seed: `foreach (var c in data.GetProperty("customers").EnumerateArray())
            db.Customers.Add(new Customer { Id = c.GetProperty("id").GetInt32(), Name = c.GetProperty("name").GetString()! });
        foreach (var o in data.GetProperty("orders").EnumerateArray())
            db.Orders.Add(new Order
            {
                Id = o.GetProperty("id").GetInt32(),
                CustomerId = o.GetProperty("customerId").GetInt32(),
                Status = Enum.Parse<OrderStatus>(o.GetProperty("status").GetString()!),
                TotalPence = o.GetProperty("totalPence").GetInt64(),
            });`,
    dtos: {
      CustomerSpend: [
        { name: 'CustomerId', type: 'int32' },
        { name: 'TotalPence', type: 'int64' },
      ],
    },
    validate(dataset, path) {
      if (!isRec(dataset)) return `${path}: expected a dataset object`
      const extra = Object.keys(dataset).find((k) => k !== 'customers' && k !== 'orders')
      if (extra) return `${path}.${extra}: is not a known table`
      const { customers, orders } = dataset
      if (!Array.isArray(customers)) return `${path}.customers: expected an array`
      if (!Array.isArray(orders)) return `${path}.orders: expected an array`
      const ids = new Set<number>()
      for (const [i, c] of customers.entries()) {
        const at = `${path}.customers[${i}]`
        const problem = fields(c, at, { id: isKey, name: (v) => typeof v === 'string' && v.trim() !== '' })
        if (problem) return problem
        const id = (c as Rec).id as number
        if (ids.has(id)) return `${at}.id: ${id} is duplicated`
        ids.add(id)
      }
      const orderIds = new Set<number>()
      for (const [i, o] of orders.entries()) {
        const at = `${path}.orders[${i}]`
        const problem = fields(o, at, {
          id: isKey,
          customerId: isKey,
          status: (v) => typeof v === 'string' && SHOP_STATUSES.includes(v),
          totalPence: (v) => Number.isSafeInteger(v) && (v as number) >= 0,
        })
        if (problem) return problem
        const order = o as Rec
        if (orderIds.has(order.id as number)) return `${at}.id: ${String(order.id)} is duplicated`
        orderIds.add(order.id as number)
        if (!ids.has(order.customerId as number)) return `${at}.customerId: no customer has id ${String(order.customerId)}`
      }
      return null
    },
  },
}

type Rec = Record<string, unknown>
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const isKey = (v: unknown) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 2 ** 31 - 1

function fields(value: unknown, path: string, checks: Record<string, (v: unknown) => boolean>): string | null {
  if (!isRec(value)) return `${path}: expected an object`
  for (const key of Object.keys(value)) if (!(key in checks)) return `${path}.${key}: is not a known column`
  for (const [key, ok] of Object.entries(checks)) if (!ok(value[key])) return `${path}.${key}: is missing or invalid`
  return null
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
        ${m.seed}
    }

    public static string Run(JsonElement data, Func<${m.context}, IQueryable<${dto}>> solve)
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
        return new JsonObject { ["rows"] = rows, ["provider"] = query.Provider.GetType().FullName, ["commands"] = commands }.ToJsonString();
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

const sqlBlock = (commands: string[]) =>
  commands.length === 0 ? 'No SQL ran.' : commands.map((c, i) => (commands.length > 1 ? `SQL command ${i + 1}:\n${c}` : `Executed SQL:\n${c}`)).join('\n\n')

/**
 * The Query contract check: null when the learner returned EF Core's own query
 * and materialising it ran exactly one SELECT, otherwise why not.
 */
export function queryContractProblem(report: QueryReport): string | null {
  if (report.provider !== EF_PROVIDER)
    return 'Query contract: the method must return the EF Core query itself. This one runs in memory, so something such as ToList() or AsEnumerable() loaded the data before the query was finished.'
  if (report.commands.length !== 1)
    return `Query contract: expected exactly one SQL command, but ${report.commands.length === 0 ? 'none ran' : `${report.commands.length} ran`}.`
  if (!/^\s*SELECT\b/i.test(report.commands[0]!)) return 'Query contract: the one SQL command must be a SELECT.'
  return null
}

/** The SQL that ran, for showing beside a case's result. */
export function querySql(report: QueryReport): string {
  return sqlBlock(report.commands)
}
