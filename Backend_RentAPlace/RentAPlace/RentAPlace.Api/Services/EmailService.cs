
// //EmailService (SMTP)
using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Options;

namespace RentAPlace.Api.Services
{
    public interface IEmailService
    {
        Task SendAsync(string to, string subject, string bodyHtml);
    }

    public class EmailService : IEmailService
    {
        private readonly MailSettings _cfg;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IOptions<MailSettings> cfg, ILogger<EmailService> logger)
        {
            _cfg = cfg.Value;
            _logger = logger;
        }

        public async Task SendAsync(string to, string subject, string bodyHtml)
        {
            if (string.IsNullOrWhiteSpace(_cfg.Host) ||
                string.IsNullOrWhiteSpace(_cfg.User) ||
                string.IsNullOrWhiteSpace(_cfg.Pass))
            {
                _logger.LogWarning("Email skipped: Mail settings missing or incomplete.");
                return;
            }

            using var msg = new MailMessage
            {
                From = new MailAddress(_cfg.From, _cfg.FromName),
                Subject = subject,
                Body = bodyHtml,
                IsBodyHtml = true
            };
            msg.To.Add(to);

            using var client = new SmtpClient(_cfg.Host, _cfg.Port)
            {
                DeliveryMethod = SmtpDeliveryMethod.Network,
                UseDefaultCredentials = false,
                Credentials = new NetworkCredential(_cfg.User, _cfg.Pass),
                EnableSsl = true // STARTTLS (587)
            };

            try
            {
                await client.SendMailAsync(msg);
                _logger.LogInformation("Email SENT → {To} ({Subject})", to, subject);
            }
            catch (Exception ex)
            {
                // Never throw – don't break API responses after DB save
                _logger.LogError(ex, "Email FAILED → {To} ({Subject})", to, subject);
            }
        }
    }
}

