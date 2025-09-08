
// //PropertiesController (public + owner CRUD + image upload)

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RentAPlace.Api.Data;
using RentAPlace.Api.Services;
using RentAPlace.Api.Contracts;
using System.Security.Claims;

namespace RentAPlace.Api.Controllers
{
  [ApiController]
  [Route("api/[controller]")]
  public class PropertiesController : ControllerBase
  {
    private readonly AppDbContext _db;
    private readonly IImageService _imageService;
    private readonly IPropertyService _svc;

    public PropertiesController(AppDbContext db, IImageService imageService, IPropertyService svc)
    {
      _db = db;
      _imageService = imageService;
      _svc = svc;
    }

    [HttpGet] public async Task<IActionResult> GetAll() => Ok(await _svc.GetAllAsync());
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => Ok(await _svc.GetAsync(id) ?? (object)NotFound());

    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] string? location, [FromQuery] string? type,
        [FromQuery] DateTime? checkIn, [FromQuery] DateTime? checkOut, [FromQuery] string? features)
        => Ok(await _svc.SearchAsync(location, type, checkIn, checkOut, features));

    [HttpPost]
    [Authorize(Roles = "Owner")]
    public async Task<IActionResult> Create([FromBody] PropertyCreateDto dto)
    {
      var ownerId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
      var id = await _svc.CreateAsync(ownerId, dto);
      return CreatedAtAction(nameof(Get), new { id }, new { id });
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Owner")]
    public async Task<IActionResult> Update(int id, [FromBody] PropertyCreateDto dto)
    {
      var ownerId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
      await _svc.UpdateAsync(ownerId, id, dto);
      return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Owner")]
    public async Task<IActionResult> Delete(
    int id,
    [FromServices] IWebHostEnvironment env)
    {
      var ownerId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
      await _svc.DeleteAsync(ownerId, id);

      // best-effort disk cleanup
      var folder = Path.Combine(env.WebRootPath, "images", $"prop-{id}");
      if (Directory.Exists(folder)) Directory.Delete(folder, recursive: true);

      return NoContent();
    }


    // GET: /api/properties/{id}/images
    // Returns array of URLs: ["/images/prop-{id}/fileName", ...]
    [HttpGet("{id:int}/images")]
    [AllowAnonymous]
    public async Task<IActionResult> GetImages([FromRoute] int id)
    {
      var urls = await _db.PropertyImages
        .Where(i => i.PropertyId == id)
        .OrderBy(i => i.SortOrder).ThenBy(i => i.Id)
        .Select(i => $"/images/prop-{id}/{i.FileName}")
        .ToListAsync();

      return Ok(urls);
    }

    // POST: /api/properties/{id}/images (single file)
    // Enforces max 5 images per property + size/type validation
    [HttpPost("{id:int}/images")]
    [Authorize(Roles = "Owner")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadImage([FromRoute] int id, IFormFile file)
    {
      if (file is null || file.Length == 0)
        return BadRequest("No file uploaded.");

      // Cap per property
      var count = await _db.PropertyImages.CountAsync(i => i.PropertyId == id);
      if (count >= 5) return BadRequest("Maximum 5 images per property.");

      // Basic validation (type + size)
      var allowed = new[] { ".jpg", ".jpeg", ".png", ".webp" };
      var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
      if (!allowed.Contains(ext))
        return BadRequest("Invalid file type. Allowed: .jpg, .jpeg, .png, .webp");

      const long maxSize = 5 * 1024 * 1024; // 5 MB
      if (file.Length > maxSize)
        return BadRequest("File too large (max 5 MB).");

      try
      {
        var url = await _imageService.SavePropertyImageAsync(id, file);
        return Created($"/api/properties/{id}/images", new { url });
      }
      catch (KeyNotFoundException)
      {
        return NotFound("Property not found.");
      }
      catch (InvalidOperationException ex)
      {
        // For example: if wwwroot not accessible, etc.
        return StatusCode(500, ex.Message);
      }
    }

    // (Optional) Batch upload up to remaining slots (so total <= 5)
    // POST: /api/properties/{id}/images/batch
    [HttpPost("{id:int}/images/batch")]
    [Authorize(Roles = "Owner")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadImages([FromRoute] int id, [FromForm] IFormFileCollection files)
    {
      if (files is null || files.Count == 0)
        return BadRequest("No files uploaded.");

      var current = await _db.PropertyImages.CountAsync(i => i.PropertyId == id);
      var remaining = Math.Max(0, 5 - current);
      if (remaining == 0)
        return BadRequest("Maximum 5 images per property.");

      var allowed = new[] { ".jpg", ".jpeg", ".png", ".webp" };
      const long maxSize = 5 * 1024 * 1024;

      var savedUrls = new List<string>();
      foreach (var file in files.Take(remaining))
      {
        if (file is null || file.Length == 0) continue;

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!allowed.Contains(ext)) continue;
        if (file.Length > maxSize) continue;

        try
        {
          savedUrls.Add(await _imageService.SavePropertyImageAsync(id, file));
        }
        catch
        {
          // Skip problematic file; continue others
        }
      }

      return Ok(new
      {
        saved = savedUrls,
        skipped = files.Count - savedUrls.Count,
        remaining = Math.Max(0, 5 - (current + savedUrls.Count))
      });
    }


    [HttpDelete("{id:int}/images")]
    [Authorize(Roles = "Owner,Admin")]
    public async Task<IActionResult> DeleteImage(
        int id,
        [FromQuery] string name,
        [FromServices] IWebHostEnvironment env,
        [FromServices] AppDbContext db)
    {
      if (string.IsNullOrWhiteSpace(name)) return BadRequest("Image name required.");

      var prop = await db.Properties.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id);
      if (prop is null) return NotFound("Property not found.");

      var role = User.FindFirstValue(ClaimTypes.Role);
      var uid = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
      if (role != "Admin" && prop.OwnerId != uid) return Forbid();

      // sanitize + decode
      var safeName = Path.GetFileName(Uri.UnescapeDataString(name));
      if (string.IsNullOrWhiteSpace(safeName)) return BadRequest("Invalid filename.");

      // remove file (best-effort)
      var folder = Path.Combine(env.WebRootPath, "images", $"prop-{id}");
      var full = Path.Combine(folder, safeName);
      if (System.IO.File.Exists(full)) System.IO.File.Delete(full);

      // remove DB record
      var rec = await db.PropertyImages
          .FirstOrDefaultAsync(i => i.PropertyId == id && i.FileName == safeName);
      if (rec != null)
      {
        db.PropertyImages.Remove(rec);
        await db.SaveChangesAsync();
      }

      return NoContent();
    }
  }
}

