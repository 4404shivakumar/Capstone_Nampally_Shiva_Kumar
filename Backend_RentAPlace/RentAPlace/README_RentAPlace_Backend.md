# RentAPlace — Backend README

This README is tailored to the uploaded **RentAPlace.zip** solution. It explains:
- Added NuGet packages
- Code‑first workflow (Db -> EF Core migrations)
- Updating the database
- Running **both web apps at the same time** (RentAPlace.Api + RentAPlace.MessagingApi)

> Target framework: **.NET 9**

## 0) Trust the .NET Developer Certificate (important)

Before running the APIs locally with HTTPS, you must install and trust the .NET dev certificate:

The first time, you may see a popup asking to allow the certificate → click Yes.

This only needs to be done once per machine.

If you face SSL errors, reset and recreate the certificate:

```bash
dotnet dev-certs https --clean
dotnet dev-certs https --trust
```

```bash
dotnet dev-certs https --trust
---

## 1) Solution layout

```
RentAPlace.sln
 ├─ RentAPlace.Api/             ← Main Web API (Users, Properties, Reservations, Reviews, Images, Auth, Mail)
 │   ├─ Data/AppDbContext.cs
 │   ├─ Migrations/*
 │   ├─ Properties/launchSettings.json (https 7041, http 5127)
 │   └─ appsettings.json (ConnectionStrings, Jwt, Mail)
 ├─ RentAPlace.MessagingApi/    ← Secondary Web API (messaging/CORS scaffolding)
 │   ├─ Data/MessagingDbContext.cs
 │   ├─ Properties/launchSettings.json (https 7082, http 5231)
 │   └─ appsettings.json
 ├─ RentAPlace.Domain/          ← Entities/Models
 └─ RentAPlace.Tests/           ← xUnit tests
```

---

## 2) Added NuGet packages (from the .csproj files)

### RentAPlace.Api
- `Microsoft.AspNetCore.Authentication.JwtBearer 9.0.8`
- `Microsoft.AspNetCore.OpenApi 9.0.8`
- `Microsoft.EntityFrameworkCore.Design 9.0.8`
- `Microsoft.EntityFrameworkCore.SqlServer 9.0.8`
- `Microsoft.EntityFrameworkCore.Tools 9.0.8`
- `Swashbuckle.AspNetCore 9.0.4`

### RentAPlace.MessagingApi
- `Microsoft.AspNetCore.OpenApi 9.0.8`
- `Microsoft.EntityFrameworkCore 9.0.8`
- `Microsoft.EntityFrameworkCore.SqlServer 9.0.8`
- `Microsoft.EntityFrameworkCore.SqlServer.Design 1.1.6` *(legacy, optional)*
- `Swashbuckle.AspNetCore 9.0.4`

### RentAPlace.Tests
- `xunit 2.9.2`, `xunit.runner.visualstudio 2.8.2`
- `Microsoft.NET.Test.Sdk 17.12.0`
- `FluentAssertions 8.6.0`
- `Moq 4.20.72`
- `coverlet.collector 6.0.2`

> If you ever need to re-add packages:  
> `dotnet add <project.csproj> package <PackageId> --version <Version>`

---

## 3) Configure connection string & dev settings

Edit **`RentAPlace.Api/appsettings.json`** and **`RentAPlace.MessagingApi/appsettings.json`**:

```jsonc
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=(localdb)\\MSSQLLocalDB;Database=RentAPlaceDB;Trusted_Connection=True;TrustServerCertificate=True;"
  },
  "Jwt": {
    "Issuer": "RentAPlace",
    "Audience": "RentAPlaceClient",
    "Key": "a_long_random_secret_32_chars_min_..."
  },
  "Mail": {
    "Host": "sandbox.smtp.mailtrap.io",
    "Port": 587,
    "User": "<mailtrap_user>",
    "Pass": "<mailtrap_pass>",
    "From": "noreply@rentaplace.local",
    "FromName": "RentAPlace"
  }
}
```

> **Tip:** Keep both APIs pointing to the same SQL Server unless you explicitly want separate DBs.

---

## 4) Code‑first workflow (Db → EF Core migrations)

> Run all EF commands from the **`RentAPlace.Api`** project folder (where `AppDbContext` lives).

### 4.1 Create the initial migration
```bash
cd RentAPlace/RentAPlace.Api
dotnet tool restore  # if needed
dotnet ef migrations add InitialCreate
```

### 4.2 Apply the migration (create/update DB)
```bash
dotnet ef database update
```

This will create tables like **Users, Properties, PropertyImages, Reservations, Reviews, Messages**, and add a check constraint `CK_Reservation_Dates` enforcing `CheckOut > CheckIn`.

> If you change entities later, run `dotnet ef migrations add <Name>` and then `dotnet ef database update` again.

---

## 5) Seeding data (optional but recommended for dev)

You can insert sample users/properties/reservations either:
- Using SQL scripts in SSMS, **or**
- Hitting your `/Users/register` and property endpoints from Swagger/HTTP client.

> Swagger UI is enabled. Once the API is running, browse to:  
> **RentAPlace.Api** → `https://localhost:7041/swagger`  
> **RentAPlace.MessagingApi** → `https://localhost:7082/swagger`

---

## 6) CORS for Angular dev

`Program.cs` in **RentAPlace.Api** registers a CORS policy that allows `http://localhost:4200` (Angular default). Ensure your Angular frontend runs on that origin.

```csharp
builder.Services.AddCors(o => o.AddPolicy("ng",
    p => p.WithOrigins("http://localhost:4200", "https://localhost:4200")
          .AllowAnyHeader().AllowAnyMethod().AllowCredentials()));
...
app.UseCors("ng");
```

---

## 7) Running both web apps at the same time

### Option A — Visual Studio (multi‑startup)
1. Open **`RentAPlace.sln`**.
2. Right‑click the solution → **Set Startup Projects…** → **Multiple startup projects**.
3. Set **RentAPlace.Api** and **RentAPlace.MessagingApi** to **Start**.
4. F5 (or Ctrl+F5).  
   - RentAPlace.Api → `https://localhost:7041` (HTTP `http://localhost:5127`)
   - RentAPlace.MessagingApi → `https://localhost:7082` (HTTP `http://localhost:5231`)

### Option B — CLI (two terminals)
```bash
# Terminal 1
cd RentAPlace/RentAPlace.Api
dotnet run

# Terminal 2
cd RentAPlace/RentAPlace.MessagingApi
dotnet run
```

> The ports are taken from each project's `Properties/launchSettings.json`.

---

## 8) Common troubleshooting

- **Login/JWT issues**: confirm `Jwt:Key`, `Issuer`, and `Audience` in `appsettings.json` match what the API uses in `Program.cs`.
- **CORS blocked**: ensure Angular origin is whitelisted in `AddCors` and `app.UseCors("ng")` is before `UseAuthentication`.
- **DB not updating**: verify you're running `dotnet ef` inside **RentAPlace.Api**; check the active connection string.
- **Swagger 404**: make sure `UseSwagger()`/`UseSwaggerUI()` are enabled and you’re on the correct port.

---

## 9) Run tests
```bash
cd RentAPlace/RentAPlace.Tests
dotnet test
```

---

## 10) Quick start (copy‑paste)

```bash
# 1) Restore and build
dotnet restore RentAPlace/RentAPlace.sln
dotnet build   RentAPlace/RentAPlace.sln

# 2) Configure DB & run migrations
cd RentAPlace/RentAPlace.Api
dotnet ef database update

# 3) Run both APIs (two terminals)
dotnet run  # (API)
# in another terminal:
cd ../RentAPlace.MessagingApi
dotnet run  # (Messaging API)
```

That’s it! The backend is up. Point your Angular frontend at `https://localhost:7041` for the main API (and `https://localhost:7082` if we call messaging endpoints).
