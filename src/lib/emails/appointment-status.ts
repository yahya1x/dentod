export interface AppointmentStatusEmailData {
  clinicName: string
  primaryColor: string
  patientName: string
  serviceName: string
  doctorName: string | null
  date: string
  time: string
  bookingRef: string
}

function baseLayout(
  clinicName: string,
  primaryColor: string,
  iconSvg: string,
  iconBg: string,
  headline: string,
  subtext: string,
  tableRows: string,
  note: string,
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${headline} – ${clinicName}</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">

          <!-- Header -->
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <span style="display:inline-block;background:${primaryColor};color:#fff;font-size:14px;font-weight:700;padding:8px 18px;border-radius:8px;letter-spacing:0.3px;">
                ${clinicName}
              </span>
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td style="background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;padding:36px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.06);">

              <!-- Icon -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding-bottom:20px;">
                    <div style="display:inline-block;width:64px;height:64px;border-radius:50%;background:${iconBg};text-align:center;line-height:64px;">
                      ${iconSvg}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-bottom:6px;">
                    <h1 style="margin:0;font-size:22px;font-weight:800;color:#0f172a;">${headline}</h1>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-bottom:28px;">
                    <p style="margin:0;font-size:14px;color:#64748b;">${subtext}</p>
                  </td>
                </tr>
              </table>

              <!-- Divider -->
              <div style="height:1px;background:#f1f5f9;margin-bottom:24px;"></div>

              <!-- Details table -->
              <table width="100%" cellpadding="0" cellspacing="0">
                ${tableRows}
              </table>

            </td>
          </tr>

          <!-- Note -->
          <tr>
            <td align="center" style="padding:20px 0 4px;">
              <p style="margin:0;font-size:12px;color:#94a3b8;">${note}</p>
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

function detailRows(d: AppointmentStatusEmailData): string {
  const rows: [string, string][] = [
    ['Service', d.serviceName],
    ...(d.doctorName ? [['Doctor', d.doctorName] as [string, string]] : []),
    ['Date', d.date],
    ['Time', d.time],
    ['Reference', `<span style="font-family:monospace;font-size:12px;color:#94a3b8;">${d.bookingRef}</span>`],
  ]
  return rows
    .map(
      ([label, value]) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;color:#94a3b8;font-size:13px;width:100px;vertical-align:top;">${label}</td>
        <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;color:#1e293b;font-size:13px;font-weight:600;">${value}</td>
      </tr>`,
    )
    .join('')
}

// ── Confirmed ────────────────────────────────────────────────────────────────

export function appointmentConfirmedHtml(d: AppointmentStatusEmailData): string {
  const iconSvg = `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" style="margin-top:16px;" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 6L9 17L4 12" stroke="${d.primaryColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`
  return baseLayout(
    d.clinicName,
    d.primaryColor,
    iconSvg,
    `${d.primaryColor}18`,
    'Appointment Confirmed!',
    `Hi <strong style="color:#334155;">${d.patientName}</strong>, your appointment has been approved by the clinic.`,
    detailRows(d),
    'Please arrive 5–10 minutes early. If you need to reschedule, contact the clinic directly.',
  )
}

export function appointmentConfirmedText(d: AppointmentStatusEmailData): string {
  return [
    `Appointment Confirmed – ${d.clinicName}`,
    '',
    `Hi ${d.patientName}, your appointment has been approved by the clinic.`,
    '',
    `Service:   ${d.serviceName}`,
    ...(d.doctorName ? [`Doctor:    ${d.doctorName}`] : []),
    `Date:      ${d.date}`,
    `Time:      ${d.time}`,
    `Reference: ${d.bookingRef}`,
    '',
    'Please arrive 5–10 minutes early. If you need to reschedule, contact the clinic directly.',
  ].join('\n')
}

// ── Cancelled ────────────────────────────────────────────────────────────────

export function appointmentCancelledHtml(d: AppointmentStatusEmailData): string {
  const iconSvg = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" style="margin-top:18px;" xmlns="http://www.w3.org/2000/svg">
    <path d="M18 6L6 18M6 6l12 12" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`
  return baseLayout(
    d.clinicName,
    d.primaryColor,
    iconSvg,
    '#fef2f2',
    'Appointment Cancelled',
    `Hi <strong style="color:#334155;">${d.patientName}</strong>, unfortunately your appointment has been cancelled by the clinic.`,
    detailRows(d),
    'To book a new appointment or for further assistance, please contact the clinic directly.',
  )
}

export function appointmentCancelledText(d: AppointmentStatusEmailData): string {
  return [
    `Appointment Cancelled – ${d.clinicName}`,
    '',
    `Hi ${d.patientName}, unfortunately your appointment has been cancelled by the clinic.`,
    '',
    `Service:   ${d.serviceName}`,
    ...(d.doctorName ? [`Doctor:    ${d.doctorName}`] : []),
    `Date:      ${d.date}`,
    `Time:      ${d.time}`,
    `Reference: ${d.bookingRef}`,
    '',
    'To book a new appointment or for further assistance, please contact the clinic directly.',
  ].join('\n')
}
