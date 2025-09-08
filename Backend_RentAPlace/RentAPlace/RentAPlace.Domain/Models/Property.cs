namespace RentAPlace.Domain.Models
{
    public class Property
    {
        public int Id { get; set; }
        public int OwnerId { get; set; }
        public User Owner { get; set; } = default!;
        public string Title { get; set; } = default!;
        public string Location { get; set; } = default!;
        public string Type { get; set; } = default!; // flat|villa|apartment
        public string? Features { get; set; } // free text; can normalize later
        public string? Description { get; set; }
        public decimal PricePerNight { get; set; }
        public double? AverageRating { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public ICollection<PropertyImage> Images { get; set; } = new List<PropertyImage>();
        public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
    }
}
