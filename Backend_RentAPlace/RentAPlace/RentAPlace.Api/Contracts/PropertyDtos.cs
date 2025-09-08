namespace RentAPlace.Api.Contracts
{
    public record PropertyCreateDto(string Title, string Location, string Type, string? Features, string? Description, decimal PricePerNight);
    public record PropertyDto(int Id, string Title, string Location, string Type, string? Features, string? Description,
                              decimal PricePerNight, int OwnerId, double? AverageRating);
}
