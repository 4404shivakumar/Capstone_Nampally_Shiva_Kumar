using Microsoft.EntityFrameworkCore;
using RentAPlace.Domain.Models;

namespace RentAPlace.Api.Data
{
  public class AppDbContext : DbContext
  {
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Property> Properties => Set<Property>();
    public DbSet<PropertyImage> PropertyImages => Set<PropertyImage>();
    public DbSet<Reservation> Reservations => Set<Reservation>();
    public DbSet<Message> Messages => Set<Message>();
    public DbSet<Review> Reviews => Set<Review>();

    // [Obsolete] // this is used to configure the model and helps with migrations
    // // the purpose obsolete is to indicate that this method may be removed in future versions
    protected override void OnModelCreating(ModelBuilder mb)
    {
      mb.Entity<User>().HasIndex(u => u.Email).IsUnique();

      mb.Entity<Property>()
        .Property(p => p.PricePerNight).HasColumnType("decimal(10,2)");

      mb.Entity<User>()
        .HasMany(u => u.Properties)
        .WithOne(p => p.Owner)
        .HasForeignKey(p => p.OwnerId)
        .OnDelete(DeleteBehavior.Restrict);

      mb.Entity<Property>()
        .HasMany(p => p.Images)
        .WithOne(i => i.Property)
        .HasForeignKey(i => i.PropertyId)
        .OnDelete(DeleteBehavior.Cascade);

      mb.Entity<PropertyImage>()
        .HasIndex(i => new { i.PropertyId, i.FileName })
        .IsUnique();

      mb.Entity<PropertyImage>()
        .Property(i => i.SortOrder)
        .HasDefaultValue(0);

        // Reservations

      mb.Entity<Property>()
        .HasMany(p => p.Reservations)
        .WithOne(r => r.Property)
        .HasForeignKey(r => r.PropertyId);

      mb.Entity<User>()
        .HasMany(u => u.Reservations)
        .WithOne(r => r.User)
        .HasForeignKey(r => r.UserId);

      mb.Entity<Message>()
        .HasOne(m => m.Sender)
        .WithMany(u => u.Messages)
        .HasForeignKey(m => m.SenderId)
        .OnDelete(DeleteBehavior.NoAction);

      
      mb.Entity<Reservation>()
      .ToTable(t => t.HasCheckConstraint("CK_Reservation_Dates", "[CheckOut] > [CheckIn]"));
      
      mb.Entity<Review>()
        .HasIndex(r => new { r.PropertyId, r.UserId }).IsUnique();
      // optional: Message constraints, lengths
      mb.Entity<Message>().Property(m => m.Content).HasMaxLength(1000);
    }
  }
}
