namespace RentAPlace.Domain.Models
{
    public class Reservation
    {
        public int Id { get; set; }
        public int PropertyId { get; set; }
        public Property Property { get; set; } = default!;
        public int UserId { get; set; }
        public User User { get; set; } = default!;
        public DateTime CheckIn { get; set; }
        public DateTime CheckOut { get; set; }
        public string Status { get; set; } = "Pending"; // Pending|Confirmed|Cancelled
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
