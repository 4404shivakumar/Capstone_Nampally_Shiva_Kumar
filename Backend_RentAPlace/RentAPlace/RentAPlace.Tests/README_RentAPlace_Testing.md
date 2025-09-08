# RentAPlace — Testing Guide

This README explains how to prepare and run tests for the RentAPlace solution.

---

## 0) Trust the .NET Developer Certificate (important)

If your tests make HTTPS calls to `https://localhost:xxxx`, you must ensure the dev certificate is trusted:

```bash
dotnet dev-certs https --trust
```

- Run this once before executing `dotnet test`.
- If you already did this for the main API, you don’t need to repeat it.
- If you face SSL or certificate trust issues in tests, reset and recreate the certificate:

```bash
dotnet dev-certs https --clean
dotnet dev-certs https --trust
```

---

## 1) Test Project Layout

```
RentAPlace.sln
 └─ RentAPlace.Tests/
     ├─ Unit/           ← Unit tests (pure logic, services, validators)
     ├─ Integration/    ← Integration tests (API endpoints, EF in-memory or test DB)
     └─ RentAPlace.Tests.csproj
```

---

## 2) Added Packages for Testing

From `RentAPlace.Tests.csproj`:

- xunit 2.9.2
- xunit.runner.visualstudio 2.8.2
- Microsoft.NET.Test.Sdk 17.12.0
- FluentAssertions 8.6.0
- Moq 4.20.72
- coverlet.collector 6.0.2

These are already included; restore automatically via `dotnet restore`.

---

## 3) Configure Test Database (for Integration Tests)

Integration tests expect a database context. Options:

1. **LocalDB / SQL Server**:  
   - Ensure the connection string in `appsettings.Test.json` (if present) points to a valid local SQL Server.
   - Apply migrations if needed: `dotnet ef database update --context AppDbContext --project RentAPlace.Api`

2. **In-Memory DB**:  
   - Some tests use `UseInMemoryDatabase("TestDb")` to avoid hitting SQL Server.

---

## 4) Running Tests

From the root solution folder:

```bash
dotnet test
```

- Runs **unit tests** and **integration tests**.
- Outputs results to console.

To run only a specific project:

```bash
cd RentAPlace.Tests
dotnet test
```

To run a specific test class:

```bash
dotnet test --filter FullyQualifiedName~Namespace.ClassName
```

---

## 5) Coverage Reports (optional)

`coverlet.collector` is included. To generate coverage:

```bash
dotnet test /p:CollectCoverage=true /p:CoverletOutputFormat=lcov
```

This creates a `coverage.info` file you can open with coverage tools (e.g., ReportGenerator, VSCode Coverage Gutters).

---

## 6) Troubleshooting

- **SSL / HTTPS errors in integration tests**: Ensure Step 0 is done (`dotnet dev-certs https --trust`).
- **DB conflicts**: Delete or reset the test DB before re-running.  
- **Missing migrations**: Run `dotnet ef migrations add <Name>` in `RentAPlace.Api` then `dotnet ef database update`.

---

## 7) Quick Start (copy‑paste)

```bash
# 1) Trust dev cert
dotnet dev-certs https --trust

# 2) Restore and build
dotnet restore RentAPlace.sln
dotnet build RentAPlace.sln

# 3) Run tests
dotnet test
```
