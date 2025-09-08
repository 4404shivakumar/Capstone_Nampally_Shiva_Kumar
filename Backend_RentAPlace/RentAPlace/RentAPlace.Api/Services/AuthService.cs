
//AuthService (JWT, hashing)

using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using RentAPlace.Api.Contracts;
using RentAPlace.Api.Data;
using RentAPlace.Domain.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace RentAPlace.Api.Services
{
    public interface IAuthService
    {
        Task<UserDto> RegisterAsync(RegisterDto dto);
        Task<string> LoginAsync(LoginDto dto);
    }

    public class AuthService : IAuthService
    {
        private readonly AppDbContext _db; private readonly IConfiguration _cfg;
        private readonly PasswordHasher<User> _hasher = new();
        public AuthService(AppDbContext db, IConfiguration cfg){ _db = db; _cfg = cfg; }

        public async Task<UserDto> RegisterAsync(RegisterDto dto)
        {
            if (await _db.Users.AnyAsync(u => u.Email == dto.Email))
                throw new InvalidOperationException("Email already registered");

            var role = Enum.TryParse<UserRole>(dto.Role, true, out var r) ? r : UserRole.Renter;
            var user = new User { FullName = dto.FullName, Email = dto.Email, Role = role };
            user.PasswordHash = _hasher.HashPassword(user, dto.Password);
            _db.Users.Add(user); await _db.SaveChangesAsync();
            return new UserDto(user.Id, user.FullName, user.Email, user.Role.ToString());
        }

        public async Task<string> LoginAsync(LoginDto dto)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);
            if (user is null) throw new UnauthorizedAccessException("Invalid credentials");
            if (_hasher.VerifyHashedPassword(user, user.PasswordHash, dto.Password)
                == PasswordVerificationResult.Failed) throw new UnauthorizedAccessException("Invalid credentials");

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),         // "sub"
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),           // for convenience
                new Claim(ClaimTypes.Name, user.FullName),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Role, user.Role.ToString())
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_cfg["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
            var token = new JwtSecurityToken(_cfg["Jwt:Issuer"], _cfg["Jwt:Audience"],
                claims, expires: DateTime.UtcNow.AddHours(1), signingCredentials: creds);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
