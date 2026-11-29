const nodemailer = require('nodemailer');
const config = require('../config');

let cachedTransporter = null;

function getTransporter() {
  if (!config.SMTP.host || !config.SMTP.user || !config.SMTP.pass) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: config.SMTP.host,
      port: config.SMTP.port,
      secure: config.SMTP.secure,
      auth: {
        user: config.SMTP.user,
        pass: config.SMTP.pass
      }
    });
  }
  return cachedTransporter;
}

async function sendEnquiryNotification(settings, enquiry) {
  const recipient = (settings.notification_email || '').trim();
  if (!recipient) return;

  const transporter = getTransporter();
  if (!transporter) return;

  const isRoom = enquiry.type === 'room';
  const subject = isRoom
    ? `New Room Enquiry (${enquiry.room_name || 'Room'}) — ${enquiry.name}`
    : `New Table Reservation (${enquiry.guests} guests) — ${enquiry.name}`;

  const lines = [
    `Diani Sparkles — New ${isRoom ? 'Room Enquiry' : 'Table Reservation'}`,
    '',
    `Name: ${enquiry.name}`,
    `Phone: ${enquiry.phone}`,
    `Guests: ${enquiry.guests}`
  ];

  if (isRoom) {
    lines.push(`Room: ${enquiry.room_name || 'Not specified'}`);
    lines.push(`Check-in: ${enquiry.check_in}`);
    lines.push(`Check-out: ${enquiry.check_out}`);
  } else {
    lines.push(`Date: ${enquiry.date}`);
    lines.push(`Time: ${enquiry.time}`);
  }

  if (enquiry.message) {
    lines.push(`Notes: ${enquiry.message}`);
  }

  lines.push('', `Open admin enquiries: ${(settings.base_url || config.BASE_URL)}/admin/enquiries`);

  try {
    await transporter.sendMail({
      from: config.SMTP.from || config.SMTP.user,
      to: recipient,
      subject,
      text: lines.join('\n')
    });
  } catch (err) {
    console.warn('[MAIL] Could not send notification email:', err.message);
  }
}

module.exports = {
  sendEnquiryNotification
};
