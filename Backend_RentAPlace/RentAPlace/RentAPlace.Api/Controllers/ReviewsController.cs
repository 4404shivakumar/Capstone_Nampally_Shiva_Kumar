
//ReviewsController (advanced / top-rated)

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RentAPlace.Api.Contracts;
using RentAPlace.Api.Data;
using RentAPlace.Domain.Models;
using System.Security.Claims;

namespace RentAPlace.Api.Controllers
{
    [ApiController, Route("api/[controller]")]
    public class ReviewsController : ControllerBase
    {
        private readonly AppDbContext _db;
        public ReviewsController(AppDbContext db){ _db = db; }

        [HttpGet("property/{propertyId:int}")]
        public async Task<IActionResult> ForProperty(int propertyId) =>
            Ok(await _db.Reviews.Where(r => r.PropertyId == propertyId)
              .Select(r => new ReviewDto(r.Id, r.PropertyId, r.UserId, r.Rating, r.Comment, r.CreatedAt))
              .ToListAsync());

        [HttpPost][Authorize(Roles="Renter,Owner,Admin")]
        public async Task<IActionResult> Add([FromBody] ReviewCreateDto dto)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            _db.Reviews.Add(new Review{ PropertyId = dto.PropertyId, UserId = userId, Rating = dto.Rating, Comment = dto.Comment });
            await _db.SaveChangesAsync();
            // update avg rating (simple recompute)
            var avg = await _db.Reviews.Where(r => r.PropertyId == dto.PropertyId).AverageAsync(r => (double?)r.Rating) ?? 0;
            var prop = await _db.Properties.FindAsync(dto.PropertyId); if (prop != null){ prop.AverageRating = avg; await _db.SaveChangesAsync(); }
            return Ok();
        }
    }
}
