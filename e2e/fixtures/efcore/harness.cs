// A hand-written query-lab harness for the EF Core feasibility test (runner-csharp.spec.ts):
// the shop-v1 model from docs/brief/05-query-labs.md, dataset A, a read-only connection and
// command capture. It returns the rows, the query provider's type and the captured SQL.
using System;
using System.Collections.Generic;
using System.Data.Common;
using System.Linq;
using System.Text.Json;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

public class Customer { public int Id { get; set; } public string Name { get; set; } = ""; public List<Order> Orders { get; set; } = new(); }
public class Order { public int Id { get; set; } public int CustomerId { get; set; } public string Status { get; set; } = ""; public long TotalPence { get; set; } public Customer? Customer { get; set; } }
public class CustomerSpend { public int CustomerId { get; set; } public long TotalPence { get; set; } }

public class ShopContext(DbContextOptions<ShopContext> options) : DbContext(options)
{
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Order> Orders => Set<Order>();
}

class __Capture : DbCommandInterceptor
{
    public bool On;
    public readonly List<string> Commands = new();
    public override InterceptionResult<DbDataReader> ReaderExecuting(DbCommand c, CommandEventData e, InterceptionResult<DbDataReader> r) { if (On) Commands.Add(c.CommandText); return r; }
    public override InterceptionResult<int> NonQueryExecuting(DbCommand c, CommandEventData e, InterceptionResult<int> r) { if (On) Commands.Add(c.CommandText); return r; }
}

public static class __Harness
{
    public static string Run(string argsJson)
    {
        using var connection = new SqliteConnection("Data Source=:memory:");
        connection.Open();
        var capture = new __Capture();
        var options = new DbContextOptionsBuilder<ShopContext>().UseSqlite(connection).AddInterceptors(capture).Options;
        using (var seed = new ShopContext(options))
        {
            seed.Database.EnsureCreated();
            seed.Customers.AddRange(new Customer { Id = 1, Name = "Ada" }, new Customer { Id = 2, Name = "Bo" }, new Customer { Id = 3, Name = "Cy" }, new Customer { Id = 4, Name = "Di" });
            seed.Orders.AddRange(
                new Order { Id = 1, CustomerId = 1, Status = "Paid", TotalPence = 500 },
                new Order { Id = 2, CustomerId = 1, Status = "Paid", TotalPence = 700 },
                new Order { Id = 3, CustomerId = 2, Status = "Paid", TotalPence = 1200 },
                new Order { Id = 4, CustomerId = 3, Status = "Cancelled", TotalPence = 9000 });
            seed.SaveChanges();
        }
        using (var readOnly = connection.CreateCommand())
        {
            readOnly.CommandText = "PRAGMA query_only = 1";
            readOnly.ExecuteNonQuery();
        }
        using var db = new ShopContext(options);
        capture.On = true;
        var query = new Learner.Solution().Solve(db);
        var rows = query.ToList().Select(r => new[] { r.CustomerId, r.TotalPence }).ToList();
        capture.On = false;
        return JsonSerializer.Serialize(new { rows, provider = query.Provider.GetType().Name, commands = capture.Commands });
    }
}
