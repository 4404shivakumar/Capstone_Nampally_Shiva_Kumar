
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RentAPlace.Domain.Models;
using RentAPlace.MessagingApi.Data;
using RentAPlace.MessagingApi.Contracts;

namespace RentAPlace.MessagingApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class MessagesController : ControllerBase
    {
        private readonly MessagingDbContext _db;
        public MessagesController(MessagingDbContext db) => _db = db;

        /// <summary>Send a message (IDs are from the main API’s Users/Properties)</summary>
        [HttpPost]
        public async Task<IActionResult> Send([FromBody] MessageCreateDto dto)
        {
            if (dto is null) return BadRequest("Body required.");
            if (string.IsNullOrWhiteSpace(dto.Content)) return BadRequest("Content required.");
            if (dto.SenderId <= 0 || dto.ReceiverId <= 0) return BadRequest("SenderId and ReceiverId must be positive.");
            if (dto.PropertyId <= 0) return BadRequest("PropertyId must be positive.");

            var entity = new Message
            {
                SenderId = dto.SenderId,
                ReceiverId = dto.ReceiverId,
                PropertyId = dto.PropertyId,
                Content = dto.Content,
                SentAt = dto.SentAt ?? DateTime.UtcNow
            };

            _db.Messages.Add(entity);
            await _db.SaveChangesAsync();

            return Created($"/api/messages/{entity.Id}", new { entity.Id });
        }

        /// <summary>Inbox for a user</summary>
        [HttpGet("inbox/{userId:int}")]
        public async Task<IActionResult> Inbox(int userId)
        {
            if (userId <= 0) return BadRequest("Invalid userId.");
            var data = await _db.Messages
                .AsNoTracking()
                .Where(m => m.ReceiverId == userId)
                .OrderByDescending(m => m.SentAt)
                .ToListAsync();
            return Ok(data);
        }

        /// <summary>Sent messages for a user</summary>
        [HttpGet("sent/{userId:int}")]
        public async Task<IActionResult> Sent(int userId)
        {
            if (userId <= 0) return BadRequest("Invalid userId.");
            var data = await _db.Messages
                .AsNoTracking()
                .Where(m => m.SenderId == userId)
                .OrderByDescending(m => m.SentAt)
                .ToListAsync();
            return Ok(data);
        }
    }
}

