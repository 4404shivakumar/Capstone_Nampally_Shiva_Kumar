

namespace RentAPlace.Api.Contracts
{
    public record RegisterDto(string FullName, string Email, string Password, string Role); // Admin|Owner|Renter
    public record LoginDto(string Email, string Password);
    public record UserDto(int Id, string FullName, string Email, string Role);
}
