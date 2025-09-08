using System.Linq;
using System.Threading.Tasks;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using RentAPlace.Api.Contracts;  
using RentAPlace.Api.Data;
using RentAPlace.Api.Services;
using RentAPlace.Domain.Models;
using RentAPlace.Tests.TestUtilities;
using Xunit;

namespace RentAPlace.Tests.Services
{
    public class PropertyServiceTests : System.IDisposable
    {
        private readonly SqlServerDb _dbFactory = new();
        private readonly AppDbContext _db;
        private readonly IPropertyService _svc;

        private readonly int _ownerId;

        public PropertyServiceTests()
        {
            _db = _dbFactory.NewContext();

            var owner = new User
            {
                FullName = "Owner",
                Email = "owner@test",
                PasswordHash = "x",
                Role = UserRole.Owner,
                IsActive = true
            };
            _db.Users.Add(owner);
            _db.SaveChanges();

            _ownerId = owner.Id;
            _svc = new PropertyService(_db);
        }

        [Fact]
        public async Task Create_And_Delete_Property_Works()
        {
            // Create
            var newId = await _svc.CreateAsync(_ownerId, new PropertyCreateDto(
                Title: "Sea View",
                Location: "Goa",
                Type: "Villa",
                Features: "Pool",
                Description: "Nice",
                PricePerNight: 250m
            ));

            newId.Should().BeGreaterThan(0);

            // Assert via DbContext (since service doesn't have ListAsync)
            var created = await _db.Properties.AsNoTracking().FirstOrDefaultAsync(p => p.Id == newId);
            created.Should().NotBeNull();
            created!.Title.Should().Be("Sea View");
            created.OwnerId.Should().Be(_ownerId);

            // Delete (note: your service requires (id, ownerId))
            await _svc.DeleteAsync(newId, _ownerId);

            // Verify deletion via DbContext
            var exists = await _db.Properties.AnyAsync(p => p.Id == newId);
            exists.Should().BeFalse();
        }
        public void Dispose() => _dbFactory.Dispose();
    }
}
