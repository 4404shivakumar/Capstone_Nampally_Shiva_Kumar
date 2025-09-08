
//UserService (Admin CRUD)

using Microsoft.EntityFrameworkCore;
using RentAPlace.Api.Contracts;
using RentAPlace.Api.Data;
using RentAPlace.Domain.Models;

namespace RentAPlace.Api.Services
{
    public interface IUserService
    {
        Task<List<UserDto>> GetAllAsync();
        Task UpdateAsync(int id, RegisterDto input);
        Task DeleteAsync(int id);
    }

    public class UserService : IUserService
    {
        private readonly AppDbContext _db;
        public UserService(AppDbContext db){ _db = db; }

        public async Task<List<UserDto>> GetAllAsync() =>
            await _db.Users.Select(u => new UserDto(u.Id, u.FullName, u.Email, u.Role.ToString())).ToListAsync();

        public async Task UpdateAsync(int id, RegisterDto input)
        {
            var u = await _db.Users.FindAsync(id) ?? throw new KeyNotFoundException();
            u.FullName = input.FullName; u.Email = input.Email;
            if (Enum.TryParse<UserRole>(input.Role, true, out var r)) u.Role = r;
            await _db.SaveChangesAsync();
        }

        public async Task DeleteAsync(int id)
        {
            var u = await _db.Users.FindAsync(id) ?? throw new KeyNotFoundException();
            _db.Users.Remove(u); await _db.SaveChangesAsync();
        }
    }
}
