namespace RentAPlace.MessagingApi.Contracts
{
    public class MessageCreateDto
    {
        public int SenderId { get; set; }
        public int ReceiverId { get; set; }
        public int PropertyId { get; set; }
        public string Content { get; set; } = string.Empty;
        // Optional: allow client to submit, otherwise we'll set UTC on server
        public DateTime? SentAt { get; set; }
    }
}
