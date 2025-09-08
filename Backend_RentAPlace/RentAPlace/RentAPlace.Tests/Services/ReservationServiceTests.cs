using System;
using System.Linq;
using System.Threading.Tasks;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Moq;
using RentAPlace.Api.Contracts;
using RentAPlace.Api.Data;
using RentAPlace.Api.Services;
using RentAPlace.Domain.Models; 
using RentAPlace.Tests.TestUtilities;
using Xunit;

namespace RentAPlace.Tests.Services
{
    public class ReservationServiceTests : IDisposable
    {
        private readonly SqlServerDb _dbFactory;
        private readonly AppDbContext _db;
        private readonly Mock<IEmailService> _email;
        private readonly IReservationService _svc;

        public ReservationServiceTests()
        {
            _dbFactory = new SqlServerDb();
            _db = _dbFactory.NewContext();

            _email = new Mock<IEmailService>(MockBehavior.Strict);

            // Seed: one owner, one renter, one property
            var owner = new User
            {
                FullName = "Owner",
                Email = "owner@rap.test",
                PasswordHash = "x",
                Role = UserRole.Owner,      // enum, not string
                IsActive = true
            };
            var renter = new User
            {
                FullName = "Renter",
                Email = "renter@rap.test",
                PasswordHash = "x",
                Role = UserRole.Renter,     // enum, not string
                IsActive = true
            };
            var prop = new Property
            {
                Title = "Sea View",
                Location = "Goa",
                Type = "Villa",
                Features = "Pool",
                Description = "Nice",
                PricePerNight = 150m,
                Owner = owner,
                IsActive = true
            };

            _db.Users.AddRange(owner, renter);
            _db.Properties.Add(prop);
            _db.SaveChanges();

            _svc = new ReservationService(_db, _email.Object);
        }

        [Fact]
        public async Task Create_Should_Insert_Pending_And_Notify_Owner()
        {
            var propId = _db.Properties.Select(p => p.Id).First();
            var renterId = _db.Users.First(u => u.Role == UserRole.Renter).Id; // enum compare

            // Expect email to owner when reservation is created
            var ownerEmail = _db.Properties.Include(p => p.Owner).First().Owner.Email;
            _email.Setup(m => m.SendAsync(
                    It.Is<string>(to => to == ownerEmail),
                    It.Is<string>(s => s.Contains("reservation", StringComparison.OrdinalIgnoreCase)),
                    It.IsAny<string>()))
                  .Returns(Task.CompletedTask)
                  .Verifiable();

            // Use positional ctor if ReservationCreateDto is a record like (int PropertyId, DateTime CheckIn, DateTime CheckOut)
            var dto = new ReservationCreateDto(
                propId,
                DateTime.UtcNow.Date.AddDays(10),
                DateTime.UtcNow.Date.AddDays(12)
            );

            var id = await _svc.CreateAsync(renterId, dto);

            id.Should().BeGreaterThan(0);

            var saved = await _db.Reservations.FindAsync(id);
            saved.Should().NotBeNull();
            saved!.Status.Should().Be("Pending");
            saved.UserId.Should().Be(renterId);
            saved.PropertyId.Should().Be(propId);

            _email.Verify();
            _email.VerifyNoOtherCalls();
        }

        [Fact]
        public async Task Create_Should_Fail_On_Overlap_And_Not_Send_Email()
        {
            var propId = _db.Properties.Select(p => p.Id).First();
            var renterId = _db.Users.First(u => u.Role == UserRole.Renter).Id;

            // Seed 10–13 (this will send an owner notification)
            await _svc.CreateAsync(renterId, new ReservationCreateDto(
                propId,
                DateTime.UtcNow.Date.AddDays(10),
                DateTime.UtcNow.Date.AddDays(13)
            ));

            // Clear the mock so the seeded email doesn't count against this test
            _email.Invocations.Clear();

            // Try 12–14 (overlap) -> should throw, and should NOT send any new email
            await FluentActions
                .Awaiting(() => _svc.CreateAsync(renterId, new ReservationCreateDto(
                    propId,
                    DateTime.UtcNow.Date.AddDays(12),
                    DateTime.UtcNow.Date.AddDays(14)
                )))
                .Should().ThrowAsync<InvalidOperationException>()
                .WithMessage("*Not available*");

            // Ensure nothing was sent during the failing attempt
            _email.VerifyNoOtherCalls();
        }

        [Fact]
        public async Task Confirm_Should_Update_Status_And_Notify_Renter()
        {
            var prop = _db.Properties.Include(p => p.Owner).First();
            var renter = _db.Users.First(u => u.Role == UserRole.Renter);

            // First create a reservation (this sends an email to owner)
            var id = await _svc.CreateAsync(renter.Id, new ReservationCreateDto(
                prop.Id,
                DateTime.UtcNow.Date.AddDays(20),
                DateTime.UtcNow.Date.AddDays(22)
            ));

            // We don't care about the earlier owner email in THIS test, so clear it
            _email.Invocations.Clear();

            // Expect ONLY the renter status email on confirm
            _email.Setup(m => m.SendAsync(
                    It.Is<string>(to => to == renter.Email),
                    It.Is<string>(s => s.Contains("status", StringComparison.OrdinalIgnoreCase)),
                    It.IsAny<string>()))
                  .Returns(Task.CompletedTask)
                  .Verifiable();

            await _svc.ConfirmAsync(prop.OwnerId, id, confirm: true);

            var saved = await _db.Reservations.FindAsync(id);
            Assert.Equal("Confirmed", saved!.Status);

            _email.Verify();       
            _email.VerifyNoOtherCalls(); 
        }

        public void Dispose() => _dbFactory.Dispose();
        private static class FluentActions
        {
            public static Func<Task> Awaiting(Func<Task> act) => act; // helper for FluentAssertions Awaiting syntax
        }
    }
}
