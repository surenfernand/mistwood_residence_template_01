import nodemailer from "nodemailer";
import { brandHeaderAttachment, emailDocument, emailFooter, goldRule } from "./email-layout.js";
import { getSiteSettings, contactFromSettings } from "./site-settings.js";

const siteUrl = (process.env.PUBLIC_SITE_URL || "http://localhost:5173").replace(/\/$/, "");

const transporter = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD
  ? nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  })
  : null;

const escapeHtml = (value) => String(value || "").replace(/[&<>'"]/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
})[c]);

const formatMoney = (n) => `LKR ${Number(n || 0).toLocaleString("en-LK")}`;

const cid = (name) => `mistwood-booking-request-${name}@mistwoodresidence`;

function stayRows(data) {
  return `<strong style="font-family:Georgia,serif;color:#103e2b">Reference:</strong> BR-${escapeHtml(data.requestId)}<br>
<strong style="font-family:Georgia,serif;color:#103e2b">Apartment:</strong> ${escapeHtml(data.apartment || "Mistwood Residence")}<br>
<strong style="font-family:Georgia,serif;color:#103e2b">Check-in:</strong> ${escapeHtml(data.checkIn)}<br>
<strong style="font-family:Georgia,serif;color:#103e2b">Check-out:</strong> ${escapeHtml(data.checkOut)}<br>
<strong style="font-family:Georgia,serif;color:#103e2b">Guests:</strong> ${escapeHtml(data.guests)}<br>
<strong style="font-family:Georgia,serif;color:#103e2b">Total:</strong> ${formatMoney(data.total)}<br>
<strong style="font-family:Georgia,serif;color:#103e2b">Payment:</strong> Not completed online<br>
<strong style="font-family:Georgia,serif;color:#103e2b">Booking status:</strong> Pending confirmation`;
}

function guestHtml(data, ctx) {
  const name = escapeHtml(data.guestName);
  const property = escapeHtml(ctx.propertyName || "Mistwood Residence");
  const contactPhone = ctx.contactPhone;
  const phoneE164 = contactPhone.replace(/\s/g, "");
  const whatsappUrl = ctx.whatsappUrl;

  const bodyHtml = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center">
<h1 class="hero-title" style="font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:34px;line-height:1.15;color:#103e2b;margin:0 0 10px">Booking request received</h1>
${goldRule("16px auto 20px")}
</td></tr></table>
<p style="font-size:16px;line-height:1.65;margin:0 0 12px"><strong style="font-family:Georgia,serif;color:#103e2b">Dear ${name},</strong></p>
<p style="font-size:16px;line-height:1.65;margin:0 0 16px">Your booking request has been received. Your reservation is currently pending confirmation. ${property} will contact you once your booking has been confirmed.</p>
<table role="presentation" style="width:100%;background:#edf1e6;border-radius:14px;margin:0 0 18px" cellspacing="0" cellpadding="0"><tr><td style="padding:18px 20px;font-size:14px;line-height:1.7">
${stayRows({ ...data, apartment: data.apartment || ctx.propertyName })}
</td></tr></table>
<p style="font-size:15px;line-height:1.6;margin:0 0 16px">Payment has not been completed online. This message is not a payment receipt and does not confirm the stay.</p>
<p style="font-size:14px;line-height:1.6;margin:0 0 18px">Questions? <a href="tel:${phoneE164}" style="color:#103e2b">${escapeHtml(contactPhone)}</a> · <a href="${whatsappUrl}" style="color:#103e2b">WhatsApp</a></p>
<p style="font-size:15px;line-height:1.6;margin:0">Warm regards,<br><strong style="font-family:Georgia,serif;color:#103e2b">The ${property} Team</strong></p>`;

  return emailDocument({
    title: `${property} — booking request received`,
    bodyHtml,
    headerCid: cid("header"),
    footerHtml: emailFooter(ctx),
  });
}

function adminHtml(data, ctx) {
  const adminBookings = `${siteUrl}/admin/booking-requests`;
  const bodyHtml = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center">
<h1 class="hero-title" style="margin:14px 0 10px;color:#103e2b;font:normal 34px Georgia,'Times New Roman',serif">New booking request</h1>
<p style="margin:0;font-size:15px;line-height:1.6;text-align:center">Reservation <strong>BR-${escapeHtml(data.requestId)}</strong> is pending confirmation.</p>
${goldRule("18px auto 22px")}
</td></tr></table>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#edf1e6;border-radius:14px;margin:0 0 18px"><tr><td style="padding:18px 20px;font-size:14px;line-height:1.75">
<strong style="font-family:Georgia,serif;color:#103e2b">Guest:</strong> ${escapeHtml(data.guestName)} (${escapeHtml(data.guestEmail)}${data.guestPhone ? `, ${escapeHtml(data.guestPhone)}` : ""})<br>
${stayRows(data)}
</td></tr></table>
<p style="font-size:15px;line-height:1.6;margin:0 0 16px">Payment has not been completed online. Review the request in admin to confirm or decline the stay.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td><a href="${adminBookings}" style="display:block;padding:14px 10px;border-radius:10px;background:#10452e;color:#fff;text-align:center;text-decoration:none;font-size:13px;font-weight:bold">Open admin bookings</a></td>
</tr></table>
<p style="margin:18px 0 0;color:#6c746d;font-size:11px;text-align:center">Internal notification for authorised Mistwood Residence staff.</p>`;

  return emailDocument({
    title: "New booking request | Mistwood Residence",
    bodyHtml,
    headerCid: cid("header"),
    footerHtml: emailFooter(ctx),
  });
}

export async function sendBookingRequestToGuest(pool, data) {
  if (!transporter) throw new Error("SMTP not configured");
  const ctx = contactFromSettings(await getSiteSettings(pool));
  const html = guestHtml(data, ctx);
  const text = `Dear ${data.guestName},\n\nYour booking request has been received.\nReference: BR-${data.requestId}\nApartment: ${data.apartment || ctx.propertyName}\nCheck-in: ${data.checkIn}\nCheck-out: ${data.checkOut}\nGuests: ${data.guests}\nTotal: ${formatMoney(data.total)}\nPayment has not been completed online.\nBooking status: Pending confirmation.\n\nMistwood Residence will contact you once your booking has been confirmed.\n`;
  return transporter.sendMail({
    from: process.env.MAIL_FROM || ctx.mailFrom,
    to: data.guestEmail,
    replyTo: ctx.contactEmail,
    subject: `${ctx.propertyName || "Mistwood Residence"} — booking request received`,
    text,
    html,
    attachments: [brandHeaderAttachment(cid("header"))],
  });
}

export async function sendBookingRequestAdminNotification(pool, data) {
  if (!transporter) throw new Error("SMTP not configured");
  const ctx = contactFromSettings(await getSiteSettings(pool));
  const html = adminHtml(data, ctx);
  const text = `New booking request BR-${data.requestId}: ${data.guestName}, ${data.checkIn}–${data.checkOut}, total ${formatMoney(data.total)}. Payment has not been completed online. Status: pending confirmation.`;
  return transporter.sendMail({
    from: process.env.MAIL_FROM || ctx.mailFrom,
    to: ctx.adminAlertEmail,
    subject: `New booking request — ${data.guestName} (${data.checkIn})`,
    text,
    html,
    attachments: [brandHeaderAttachment(cid("header"))],
  });
}
