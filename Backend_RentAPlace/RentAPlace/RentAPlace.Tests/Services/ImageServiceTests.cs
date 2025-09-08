using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Moq;
using RentAPlace.Api.Data;
using RentAPlace.Api.Services;
using RentAPlace.Domain.Models;
using RentAPlace.Tests.TestUtilities;
using Xunit;

namespace RentAPlace.Tests.Services
{
    public class ImageServiceTests : System.IDisposable
    {
        private readonly SqlServerDb _dbFactory = new();
        private readonly AppDbContext _db;
        private readonly Mock<IWebHostEnvironment> _env = new();
        private readonly IImageService _svc;

        private readonly string _root;

        public ImageServiceTests()
        {
            _db = _dbFactory.NewContext();

            var owner = new User { FullName = "Owner", Email = "o@t", PasswordHash = "x", Role = UserRole.Owner, IsActive = true };
            var prop = new Property { Owner = owner, Title = "T", Location = "L", Type = "Apt", PricePerNight = 100m, IsActive = true };
            _db.Properties.Add(prop);
            _db.SaveChanges();

            _root = Path.Combine(Path.GetTempPath(), "rap-wwwroot-tests");
            if (Directory.Exists(_root)) Directory.Delete(_root, true);
            Directory.CreateDirectory(_root);

            _env.SetupGet(e => e.WebRootPath).Returns(_root);

            _svc = new ImageService(_env.Object, _db);
        }

        [Fact]
        public async Task SavePropertyImage_Writes_File_And_Persists_Row()
        {
            var propId = _db.Properties.Select(p => p.Id).First();

            var bytes = Encoding.UTF8.GetBytes("fake-image");
            using var stream = new MemoryStream(bytes);
            IFormFile file = new FormFile(stream, 0, bytes.Length, "file", "a.jpg");

            var url = await _svc.SavePropertyImageAsync(propId, file);

            url.Should().Contain($"/images/prop-{propId}/");

            var saved = await _db.PropertyImages.FirstOrDefaultAsync(i => i.PropertyId == propId);
            saved.Should().NotBeNull();

            var fullPath = Path.Combine(_root, "images", $"prop-{propId}", saved!.FileName);
            File.Exists(fullPath).Should().BeTrue();
        }

        [Fact]
        public async Task SavePropertyImage_InvalidProperty_Throws()
        {
            var unknownPropertyId = 999;

            var bytes = Encoding.UTF8.GetBytes("fake-image");
            using var stream = new MemoryStream(bytes);
            IFormFile file = new FormFile(stream, 0, bytes.Length, "file", "a.jpg");

            var act = () => _svc.SavePropertyImageAsync(unknownPropertyId, file);
            await Assert.ThrowsAsync<KeyNotFoundException>(act);
        }

        public void Dispose()
        {
            if (Directory.Exists(_root)) Directory.Delete(_root, true);
            _dbFactory.Dispose();
        }
    }
}
