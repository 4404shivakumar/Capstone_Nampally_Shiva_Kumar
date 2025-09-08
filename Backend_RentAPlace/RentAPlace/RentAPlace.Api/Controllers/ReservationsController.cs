
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RentAPlace.Api.Contracts;
using RentAPlace.Api.Services;

namespace RentAPlace.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReservationsController : ControllerBase
    {
        private readonly IReservationService _svc;

        public ReservationsController(IReservationService svc)
        {
            _svc = svc;
        }

        /// <summary>
        /// Create a reservation (Renter only)
        /// </summary>
        [HttpPost]
        [Authorize(Roles = "Renter")]
        public async Task<IActionResult> Create([FromBody] ReservationCreateDto dto)
        {
            // Guard early to avoid DB CHECK exception
            if (dto.CheckOut <= dto.CheckIn)
                return BadRequest("Check-out must be after check-in.");

            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            try
            {
                var id = await _svc.CreateAsync(userId, dto);

                // Safer Created response that won't throw if route names change
                return Created($"/api/reservations/{id}", new { id });
            }
            catch (KeyNotFoundException)
            {
                return NotFound("Property not found.");
            }
            catch (InvalidOperationException ex)
            {
                // Used for overlap or business-rule conflicts
                return Conflict(ex.Message);
            }
            catch (Exception)
            {
                // Last-resort guard
                return StatusCode(500, "Unexpected error while creating reservation.");
            }
        }

        /// <summary>
        /// Owner confirms or rejects a reservation
        /// </summary>
        [HttpPut("{id:int}/confirm")]
        [Authorize(Roles = "Owner")]
        public async Task<IActionResult> Confirm(int id, [FromQuery] bool approve = true)
        {
            int ownerId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            try
            {
                await _svc.ConfirmAsync(ownerId, id, approve);
                return NoContent();
            }
            catch (KeyNotFoundException)
            {
                return NotFound("Reservation not found for this owner.");
            }
            catch (Exception)
            {
                return StatusCode(500, "Unexpected error while confirming reservation.");
            }
        }

        /// <summary>
        /// Get reservation by id (any authenticated user)
        /// </summary>
        [HttpGet("{id:int}")]
        [Authorize]
        public async Task<ActionResult<ReservationDto>> GetById(int id)
        {
            var dto = await _svc.GetByIdAsync(id);
            if (dto == null) return NotFound();
            return Ok(dto);
        }

        /// <summary>
        /// Get my reservations (Renter → by user, Owner → by owner)
        /// </summary>
        [HttpGet("me")]
        [Authorize(Roles = "Renter,Owner,Admin")]
        public async Task<IActionResult> Mine()
        {
            var role = User.FindFirstValue(ClaimTypes.Role)!;
            int id = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            if (role == "Owner")
                return Ok(await _svc.ByOwnerAsync(id));

            // For Admin we can choose a view; simplest: return their own bookings (likely none)
            return Ok(await _svc.ByUserAsync(id));
        }
    }
}
