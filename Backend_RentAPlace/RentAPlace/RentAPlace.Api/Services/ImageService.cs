
using Microsoft.EntityFrameworkCore;
using RentAPlace.Api.Data;
using RentAPlace.Domain.Models;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;

namespace RentAPlace.Api.Services
{
    public interface IImageService
    {
        Task<string> SavePropertyImageAsync(int propertyId, IFormFile file);
    }

    public class ImageService : IImageService
    {
        private readonly IWebHostEnvironment _env;
        private readonly AppDbContext _db;

        public ImageService(IWebHostEnvironment env, AppDbContext db)
        {
            _env = env; _db = db;
        }

        public async Task<string> SavePropertyImageAsync(int propertyId, IFormFile file)
        {
            var prop = await _db.Properties.FindAsync(propertyId)
                       ?? throw new KeyNotFoundException("Property not found.");

            var webRoot = _env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");

            // Ensure /images is a directory, not a file
            var imagesRoot = Path.Combine(webRoot, "images");
            if (File.Exists(imagesRoot))
            {
                throw new InvalidOperationException(@"Found a FILE at wwwroot\images. Please delete or rename it to allow images folder.");
            }
            Directory.CreateDirectory(imagesRoot);

            // Create /images/prop-<id>
            var folder = Path.Combine(imagesRoot, $"prop-{propertyId}");
            Directory.CreateDirectory(folder);

            var fileName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
            var fullPath = Path.Combine(folder, fileName);

            using (var stream = System.IO.File.Create(fullPath))
                await file.CopyToAsync(stream);

            // Build public URL (served by app.UseStaticFiles)
            var url = $"/images/prop-{propertyId}/{fileName}";

            _db.PropertyImages.Add(new PropertyImage
            {
                PropertyId = propertyId,
                FileName = fileName
                // If you added Url column, also set: Url = url
            });
            await _db.SaveChangesAsync();

            return url;
        }
    }
}