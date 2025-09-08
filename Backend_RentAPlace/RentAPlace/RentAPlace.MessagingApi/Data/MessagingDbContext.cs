using Microsoft.EntityFrameworkCore;
using RentAPlace.Domain.Models;

namespace RentAPlace.MessagingApi.Data
{
    public class MessagingDbContext : DbContext
    {
        public MessagingDbContext(DbContextOptions<MessagingDbContext> options) : base(options) {}
        public DbSet<Message> Messages => Set<Message>();

        protected override void OnModelCreating(ModelBuilder mb)
        {
            
            mb.Entity<Message>().ToTable("Messages");

            // Basic column constraints
            mb.Entity<Message>().Property(m => m.Content).HasMaxLength(1000);
            mb.Entity<Message>().Property(m => m.SentAt).HasDefaultValueSql("GETUTCDATE()");

            // Helpful indexes for inbox/sent queries
            mb.Entity<Message>().HasIndex(m => new { m.ReceiverId, m.SentAt });
            mb.Entity<Message>().HasIndex(m => new { m.SenderId, m.SentAt });

        }
    }
}
