
//UsersController (auth + admin)
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RentAPlace.Api.Contracts;
using RentAPlace.Api.Services;

namespace RentAPlace.Api.Controllers
{
    [ApiController, Route("api/[controller]")]
    public class UsersController : ControllerBase
    {
        private readonly IAuthService _auth; private readonly IUserService _users;
        public UsersController(IAuthService auth, IUserService users){ _auth = auth; _users = users; }

        [HttpPost("register")][AllowAnonymous]
        public async Task<ActionResult<UserDto>> Register([FromBody] RegisterDto dto) => Ok(await _auth.RegisterAsync(dto));

        [HttpPost("login")][AllowAnonymous]
        public async Task<ActionResult<string>> Login([FromBody] LoginDto dto) => Ok(await _auth.LoginAsync(dto));

        [HttpGet][Authorize(Roles = "Admin")]
        public async Task<ActionResult<List<UserDto>>> GetAll() => Ok(await _users.GetAllAsync());

        [HttpPut("{id:int}")][Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update(int id, [FromBody] RegisterDto dto){ await _users.UpdateAsync(id, dto); return NoContent(); }

        [HttpDelete("{id:int}")][Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id){ await _users.DeleteAsync(id); return NoContent(); }
    }
}
