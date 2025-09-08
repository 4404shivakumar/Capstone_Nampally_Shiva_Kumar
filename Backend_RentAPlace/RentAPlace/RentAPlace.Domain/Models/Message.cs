//used by separate messaging API too
namespace RentAPlace.Domain.Models
{
    public class Message
    {
        public int Id { get; set; }
        public int SenderId { get; set; }    // user or owner
        public User Sender { get; set; } = default!;
        public int ReceiverId { get; set; }  // user or owner
        public int? PropertyId { get; set; } // optional context
        public string Content { get; set; } = default!;
        public DateTime SentAt { get; set; } = DateTime.UtcNow;
    }
}
