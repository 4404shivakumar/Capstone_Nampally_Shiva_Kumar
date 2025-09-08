namespace RentAPlace.Api.Contracts
{
    public record ReviewCreateDto(int PropertyId, int Rating, string? Comment);
    public record ReviewDto(int Id, int PropertyId, int UserId, int Rating, string? Comment, DateTime CreatedAt);
}
