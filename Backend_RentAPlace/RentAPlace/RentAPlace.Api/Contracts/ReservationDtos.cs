namespace RentAPlace.Api.Contracts
{
    public record ReservationCreateDto(int PropertyId, DateTime CheckIn, DateTime CheckOut);
    public record ReservationDto(int Id, int PropertyId, int UserId, DateTime CheckIn, DateTime CheckOut, string Status);
}
