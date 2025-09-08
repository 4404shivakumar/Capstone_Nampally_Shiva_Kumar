//ReservationService (book/confirm/cancel + email)

using Microsoft.EntityFrameworkCore;
using RentAPlace.Api.Contracts;
using RentAPlace.Api.Data;
using RentAPlace.Domain.Models;

namespace RentAPlace.Api.Services
{
    public interface IReservationService
    {
        Task<int> CreateAsync(int userId, ReservationCreateDto dto);
        Task ConfirmAsync(int ownerId, int reservationId, bool confirm);
        Task<ReservationDto?> GetByIdAsync(int reservationId);
        Task<List<ReservationDto>> ByUserAsync(int userId);
        Task<List<ReservationDto>> ByOwnerAsync(int ownerId);
    }

    public class ReservationService : IReservationService
    {
        private readonly AppDbContext _db;
        private readonly IEmailService _email;

        public ReservationService(AppDbContext db, IEmailService email)
        {
            _db = db;
            _email = email;
        }

        public async Task<int> CreateAsync(int userId, ReservationCreateDto dto)
        {
            // 1) Validate property exists (and get owner for email)
            var prop = await _db.Properties
                .Include(p => p.Owner)
                .FirstOrDefaultAsync(p => p.Id == dto.PropertyId);

            if (prop == null)
                throw new KeyNotFoundException();

           
            if (dto.CheckOut <= dto.CheckIn)
                throw new InvalidOperationException("Check-out must be after check-in.");

            bool overlap = await _db.Reservations.AnyAsync(r =>
                r.PropertyId == dto.PropertyId &&
                r.Status != "Cancelled" &&
                r.CheckIn < dto.CheckOut &&   // existing starts before new ends
                dto.CheckIn < r.CheckOut      // and new starts before existing ends
            );

            if (overlap)
                throw new InvalidOperationException("Property is not available for the selected dates.");

            // 5) Create and save
            var res = new Reservation
            {
                UserId = userId,
                PropertyId = dto.PropertyId,
                CheckIn = dto.CheckIn,
                CheckOut = dto.CheckOut,
                Status = "Pending"
            };

            _db.Reservations.Add(res);
            await _db.SaveChangesAsync(); 

            
            try
            {
                var owner = await _db.Properties
                .Where(p => p.Id == dto.PropertyId)
                .Select(p => p.Owner)
                .FirstAsync();

                await _email.SendAsync(owner.Email, "New reservation request",
                    $"A user requested to book your property \"(Property ID: {dto.PropertyId}).\" ");

            }
            catch
            {
                // swallow email errors (log if you have ILogger)
            }

            return res.Id;
        }

        public async Task ConfirmAsync(int ownerId, int reservationId, bool confirm)
        {
            // Load reservation with property + owner
            var res = await _db.Reservations
                .Include(r => r.Property).ThenInclude(p => p.Owner)
                .FirstOrDefaultAsync(r => r.Id == reservationId && r.Property.OwnerId == ownerId);

            if (res == null)
                throw new KeyNotFoundException();

            res.Status = confirm ? "Confirmed" : "Cancelled";
            await _db.SaveChangesAsync();

            // Notify renter (non-blocking for API)
            try
            {
                var userEmail = await _db.Users
                    .Where(u => u.Id == res.UserId)
                    .Select(u => u.Email)
                    .FirstAsync();

                await _email.SendAsync(
                    userEmail,
                    "Reservation status updated",
                    $"Your reservation #{res.Id} is {res.Status}."
                );
            }
            catch
            {
                // swallow email errors
            }
        }

        public async Task<ReservationDto?> GetByIdAsync(int reservationId)
        {
            return await _db.Reservations
                .AsNoTracking()
                .Where(r => r.Id == reservationId)
                .Select(r => new ReservationDto(
                    r.Id, r.PropertyId, r.UserId, r.CheckIn, r.CheckOut, r.Status
                ))
                .FirstOrDefaultAsync();
        }

        public async Task<List<ReservationDto>> ByUserAsync(int userId)
        {
            return await _db.Reservations
                .AsNoTracking()
                .Where(r => r.UserId == userId)
                .OrderByDescending(r => r.CheckIn)
                .Select(r => new ReservationDto(
                    r.Id, r.PropertyId, r.UserId, r.CheckIn, r.CheckOut, r.Status
                ))
                .ToListAsync();
        }

        public async Task<List<ReservationDto>> ByOwnerAsync(int ownerId)
        {
            return await _db.Reservations
                .AsNoTracking()
                .Where(r => r.Property.OwnerId == ownerId)
                .OrderByDescending(r => r.CheckIn)
                .Select(r => new ReservationDto(
                    r.Id, r.PropertyId, r.UserId, r.CheckIn, r.CheckOut, r.Status
                ))
                .ToListAsync();
        }
    }
}
