//PropertyService (Owner CRUD + search helpers)

using Microsoft.EntityFrameworkCore;
using RentAPlace.Api.Contracts;
using RentAPlace.Api.Data;
using RentAPlace.Domain.Models;

namespace RentAPlace.Api.Services
{
    public interface IPropertyService
    {
        Task<List<PropertyDto>> GetAllAsync();
        Task<PropertyDto?> GetAsync(int id);
        Task<int> CreateAsync(int ownerId, PropertyCreateDto dto);
        Task UpdateAsync(int ownerId, int id, PropertyCreateDto dto);
        Task DeleteAsync(int ownerId, int id);
        Task<List<PropertyDto>> SearchAsync(string? location, string? type, DateTime? checkIn, DateTime? checkOut, string? features);
    }

    public class PropertyService : IPropertyService
    {
        private readonly AppDbContext _db;
        public PropertyService(AppDbContext db){ _db = db; }

        public async Task<List<PropertyDto>> GetAllAsync() =>
            await _db.Properties.Select(p => new PropertyDto(p.Id, p.Title, p.Location, p.Type, p.Features, p.Description, p.PricePerNight, p.OwnerId, p.AverageRating)).ToListAsync();

        public async Task<PropertyDto?> GetAsync(int id) =>
            await _db.Properties.Where(p => p.Id == id)
                .Select(p => new PropertyDto(p.Id, p.Title, p.Location, p.Type, p.Features, p.Description, p.PricePerNight, p.OwnerId, p.AverageRating))
                .FirstOrDefaultAsync();

        public async Task<int> CreateAsync(int ownerId, PropertyCreateDto dto)
        {
            var p = new Property {
                OwnerId = ownerId, Title = dto.Title, Location = dto.Location, Type = dto.Type,
                Features = dto.Features, Description = dto.Description, PricePerNight = dto.PricePerNight
            };
            _db.Properties.Add(p); await _db.SaveChangesAsync(); return p.Id;
        }

        public async Task UpdateAsync(int ownerId, int id, PropertyCreateDto dto)
        {
            var p = await _db.Properties.FirstOrDefaultAsync(x => x.Id == id && x.OwnerId == ownerId)
                    ?? throw new KeyNotFoundException();
            p.Title = dto.Title; p.Location = dto.Location; p.Type = dto.Type; p.Features = dto.Features;
            p.Description = dto.Description; p.PricePerNight = dto.PricePerNight;
            await _db.SaveChangesAsync();
        }

        public async Task DeleteAsync(int ownerId, int id)
        {
            var p = await _db.Properties.FirstOrDefaultAsync(x => x.Id == id && x.OwnerId == ownerId)
                    ?? throw new KeyNotFoundException();
            _db.Properties.Remove(p); await _db.SaveChangesAsync();
        }

        public async Task<List<PropertyDto>> SearchAsync(string? location, string? type, DateTime? checkIn, DateTime? checkOut, string? features)
        {
            var q = _db.Properties.AsQueryable();
            if (!string.IsNullOrWhiteSpace(location)) q = q.Where(p => p.Location.Contains(location));
            if (!string.IsNullOrWhiteSpace(type)) q = q.Where(p => p.Type == type);
            if (!string.IsNullOrWhiteSpace(features)) q = q.Where(p => p.Features != null && p.Features.Contains(features));
            if (checkIn.HasValue && checkOut.HasValue)
            {
                // availability: no overlapping reservation
                q = q.Where(p => !_db.Reservations.Any(r => r.PropertyId == p.Id &&
                    !(r.CheckOut <= checkIn.Value || r.CheckIn >= checkOut.Value)));
            }
            return await q.Select(p => new PropertyDto(p.Id, p.Title, p.Location, p.Type, p.Features, p.Description, p.PricePerNight, p.OwnerId, p.AverageRating)).ToListAsync();
        }
    }
}
