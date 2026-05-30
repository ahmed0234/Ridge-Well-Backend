export type ContactFormData = {
  name: string;
  phone: string;
  email: string;
  zip: string;
  service: string;
  comments?: string;
};

const C = {
  cream: "#F4DEBF",
  plum: "#4C2733",
  coral: "#E86240",
  wine: "#461E2D",
} as const;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function detailRow(label: string, value: string): string {
  const safe = escapeHtml(value);
  return `
    <tr>
      <td style="padding:0 0 20px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
          <tr>
            <td style="padding:16px 20px;background-color:${C.cream};border-left:3px solid ${C.coral};">
              <p style="margin:0 0 6px 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;line-height:1.4;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${C.plum};">
                ${label}
              </p>
              <p style="margin:0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;font-weight:500;color:${C.wine};">
                ${label === "Email" ? `<a href="mailto:${safe}" style="color:${C.wine};text-decoration:none;">${safe}</a>` : label === "Phone" ? `<a href="tel:${safe.replace(/\s/g, "")}" style="color:${C.wine};text-decoration:none;">${safe}</a>` : safe}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
}

export function buildEmailHtml(data: ContactFormData): string {
  const name = escapeHtml(data.name);
  const service = escapeHtml(data.service);
  const replyMailto = `mailto:${escapeHtml(data.email)}?subject=${encodeURIComponent(`Re: Your ${data.service} inquiry`)}`;

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no" />
  <title>New inquiry from ${name}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style type="text/css">
    body, table, td, p, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    @media only screen and (max-width: 620px) {
      .wrapper { width: 100% !important; max-width: 100% !important; }
      .outer-pad { padding: 24px 16px !important; }
      .header-pad { padding: 32px 24px !important; }
      .body-pad { padding: 28px 20px 32px !important; }
      .headline { font-size: 26px !important; line-height: 1.25 !important; }
      .cta-cell { padding: 0 20px 32px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;width:100%;background-color:${C.plum};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">
    New inquiry from ${name} — ${service}
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:${C.plum};">
    <tr>
      <td align="center" class="outer-pad" style="padding:40px 20px;">

        <table role="presentation" class="wrapper" width="600" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;width:100%;max-width:600px;">

          <!-- Header -->
          <tr>
            <td class="header-pad" style="padding:40px 40px 36px;background-color:${C.wine};border-radius:8px 8px 0 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                <tr>
                  <td>
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-bottom:16px;">
                      <tr>
                        <td style="width:4px;height:32px;background-color:${C.coral};font-size:0;line-height:0;">&nbsp;</td>
                        <td style="padding-left:14px;">
                          <h1 class="headline" style="margin:0;font-family:Georgia,'Times New Roman',Times,serif;font-size:30px;line-height:1.2;font-weight:400;color:${C.cream};">
                            ${name}
                          </h1>
                        </td>
                      </tr>
                    </table>
                    <p style="margin:0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:${C.cream};">
                      New contact form inquiry
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Service highlight -->
          <tr>
            <td style="padding:0;background-color:${C.plum};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                <tr>
                  <td style="padding:20px 40px;background-color:${C.plum};">
                    <p style="margin:0 0 4px 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;line-height:1.4;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${C.cream};">
                      Requested service
                    </p>
                    <p style="margin:0;font-family:Georgia,'Times New Roman',Times,serif;font-size:20px;line-height:1.35;font-weight:400;color:${C.cream};">
                      ${service}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="body-pad" style="padding:32px 40px 8px;background-color:${C.cream};">
              <p style="margin:0 0 24px 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:${C.plum};">
                Review the details below and follow up when you are ready.
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                ${detailRow("Name", data.name)}
                ${detailRow("Phone", data.phone)}
                ${detailRow("Email", data.email)}
                ${detailRow("ZIP code", data.zip)}
                ${data.comments ? detailRow("Comments", data.comments) : ""}
              </table>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td class="cta-cell" align="center" style="padding:8px 40px 40px;background-color:${C.cream};border-radius:0 0 8px 8px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                <tr>
                  <td align="center" style="background-color:${C.coral};border-radius:4px;">
                    <!--[if mso]>
                    <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${replyMailto}" style="height:48px;v-text-anchor:middle;width:220px;" arcsize="9%" strokecolor="${C.coral}" fillcolor="${C.coral}">
                      <w:anchorlock/>
                      <center style="color:${C.cream};font-family:'Segoe UI',sans-serif;font-size:15px;font-weight:600;">Reply to ${name}</center>
                    </v:roundrect>
                    <![endif]-->
                    <!--[if !mso]><!-->
                    <a href="${replyMailto}" target="_blank" style="display:inline-block;padding:14px 32px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.4;font-weight:600;color:${C.cream};text-decoration:none;background-color:${C.coral};border-radius:4px;">
                      Reply to ${name}
                    </a>
                    <!--<![endif]-->
                  </td>
                </tr>
              </table>
              <p style="margin:20px 0 0 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:${C.plum};">
                Or email directly at
                <a href="mailto:${escapeHtml(data.email)}" style="color:${C.wine};font-weight:600;text-decoration:underline;">${escapeHtml(data.email)}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:28px 20px 0;">
              <p style="margin:0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:${C.cream};">
                This message was sent from your website contact form.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
