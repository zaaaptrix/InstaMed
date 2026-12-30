import html
import logging

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

BREVO_API_ENDPOINT = "https://api.brevo.com/v3/smtp/email"


def send_password_reset_email(
    to_email: str, user_name: str, reset_link: str, expires_minutes: int
) -> None:
    """Send password reset email via Brevo REST API (console fallback when unset)."""
    if not settings.brevo_api_key or not settings.email_sender:
        message = (
            "\n"
            "================ INSTAMED DEV EMAIL (BREVO NOT CONFIGURED) ================\n"
            f"To:      {user_name} <{to_email}>\n"
            "Subject: Reset your InstaMed password\n"
            f"Expires: in {expires_minutes} minutes\n"
            f"Link:    {reset_link}\n"
            "===========================================================================\n"
        )
        print(message, flush=True)
        logger.info("Password reset link logged to console for %s", to_email)
        return

    safe_name = html.escape(user_name)
    safe_link = html.escape(reset_link)
    html_content = f"""
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; color: #151a17;">
      <div style="background: #0f5c4d; color: #ffffff; padding: 20px 24px; border-radius: 12px 12px 0 0;">
        <h2 style="margin: 0; font-size: 20px;">InstaMed</h2>
      </div>
      <div style="border: 1px solid #e4e7e4; border-top: none; border-radius: 0 0 12px 12px; padding: 24px; background: #ffffff;">
        <p style="margin-top: 0;">Hi {safe_name},</p>
        <p style="line-height: 1.5; color: #47524c;">
          We received a request to reset your InstaMed password. Click the button below to choose a new password.
          This link expires in <strong>{expires_minutes} minutes</strong>.
        </p>
        <p style="margin: 24px 0;">
          <a href="{safe_link}" style="display: inline-block; background: #0f5c4d; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 12px; color: #5f6a63; word-break: break-all;">
          Or copy this link into your browser:<br />
          <a href="{safe_link}" style="color: #2c6b8a;">{safe_link}</a>
        </p>
        <p style="font-size: 12px; color: #5f6a63; margin-bottom: 0;">
          If you didn’t request this, you can safely ignore this email.
        </p>
      </div>
    </div>
    """

    payload = {
        "sender": {"name": "InstaMed", "email": settings.email_sender},
        "to": [{"email": to_email, "name": user_name}],
        "subject": "Reset your InstaMed password",
        "htmlContent": html_content,
        "textContent": (
            f"Hi {user_name},\n\n"
            f"Reset your InstaMed password using this link (expires in {expires_minutes} minutes):\n"
            f"{reset_link}\n\n"
            "If you didn't request this, you can safely ignore this email."
        ),
    }

    try:
        response = httpx.post(
            BREVO_API_ENDPOINT,
            headers={
                "api-key": settings.brevo_api_key,
                "accept": "application/json",
                "content-type": "application/json",
            },
            json=payload,
            timeout=10.0,
        )
        if response.status_code >= 400:
            logger.error(
                "Brevo email failed (HTTP %s): %s",
                response.status_code,
                response.text[:300],
            )
    except httpx.HTTPError as exc:
        logger.error("Could not reach Brevo API: %s", exc)
