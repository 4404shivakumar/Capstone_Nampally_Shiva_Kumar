namespace RentAPlace.Domain.Models
{
    public class PropertyImage
    {
        public int Id { get; set; }
        public int PropertyId { get; set; }
        public Property Property { get; set; } = default!;
        public string FileName { get; set; } = default!; // stored in /wwwroot/images
        public int? SortOrder { get; set; }
    }
}
