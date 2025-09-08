
using Microsoft.EntityFrameworkCore;
using RentAPlace.MessagingApi.Data;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// Services
builder.Services.AddControllers();

// Swagger (UI + doc)
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "RentAPlace Messaging API",
        Version = "v1",
        Description = "Endpoints for sending and listing user messages tied to properties."
    });
});

// EF Core (make sure the connection string name exists in appsettings)
builder.Services.AddDbContext<MessagingDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));


builder.Services.AddCors(opt =>
{
    opt.AddPolicy("AllowDev",
        p => p.WithOrigins("http://localhost:4200")   // your Angular dev origin
              .AllowAnyHeader()
              .AllowAnyMethod());
});


var app = builder.Build();

// Pipeline
// Enable Swagger in all environments so you can test easily
app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "RentAPlace Messaging API v1");
    // c.RoutePrefix = string.Empty; // uncomment if you want Swagger at "/" root
});

// In dev, you can skip HTTPS redirection to avoid the port warning
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}
app.UseHttpsRedirection();
app.UseCors("AllowDev"); 
app.MapControllers();
app.Run();
