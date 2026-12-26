export interface PasswordResetData {
  clinicName: string
  primaryColor: string
  patientName: string
  resetUrl: string
}

export function passwordResetHtml(d: PasswordResetData): string {
  const accent = d.primaryColor

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your password – ${d.clinicName}</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">

          <!-- Header -->
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <span style="display:inline-block;background:${accent};color:#fff;font-size:14px;font-weight:700;padding:8px 18px;border-radius:8px;letter-spacing:0.3px;">
                ${d.clinicName}
              </span>
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td style="background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;padding:36px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
              <h1 style="margin:0 0 6px;font-size:22px;font-weight:800;color:#0f172a;">Reset your password</h1>
              <p style="margin:0 0 24px;font-size:14px;color:#64748b;">
                Hi <strong style="color:#334155;">${d.patientName}</strong>, we received a request to reset your password. Click the button below to choose a new one. This link expires in 1 hour.
              </p>

              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:8px 0 20px;">
                    <a href="${d.resetUrl}" style="display:inline-block;background:${accent};color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:10px;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:12px;color:#94a3b8;word-break:break-all;">
                Or paste this link into your browser:<br />
                <span style="color:#64748b;">${d.resetUrl}</span>
              </p>
            </td>
          </tr>

          <!-- Note -->
          <tr>
            <td align="center" style="padding:20px 0 4px;">
              <p style="margin:0;font-size:12px;color:#94a3b8;">
                If you didn't request this, you can safely ignore this email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding-top:12px;">
              <p style="margin:0;font-size:11px;color:#cbd5e1;">
                Powered by <strong style="color:#64748b;">DentoD</strong>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export function passwordResetText(d: PasswordResetData): string {
  return [
    `Reset your password – ${d.clinicName}`,
    ``,
    `Hi ${d.patientName}, we received a request to reset your password.`,
    `Open the link below to choose a new one (expires in 1 hour):`,
    ``,
    d.resetUrl,
    ``,
    `If you didn't request this, you can safely ignore this email.`,
  ].join('\n')
}
