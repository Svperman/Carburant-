const nodemailer = require('nodemailer');
require('dotenv').config();

const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = process.env.SMTP_PORT;
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const ALERT_EMAIL_TO = process.env.ALERT_EMAIL_TO; // recipient
const ALERT_EMAIL_FROM = process.env.ALERT_EMAIL_FROM || process.env.SMTP_USER;

let transporter = null;

function initTransporter() {
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !ALERT_EMAIL_TO) {
    console.log('Mailer: SMTP not configured. Skipping email notifications.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT, 10),
    secure: SMTP_PORT == 465, // true for 465, false for other ports
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });

  return transporter;
}

async function sendNewPriceNotification(priceData) {
  try {
    if (!transporter) initTransporter();
    if (!transporter) return false;

    const subject = `Nouveaux prix carburant — Gazole ${priceData.gazole !== null ? priceData.gazole + '€/L' : 'N/D'}`;

    const html = `
      <h2>Nouveaux prix enregistrés</h2>
      <p>Date: ${priceData.date}</p>
      <table border="0" cellpadding="6">
        <tr><td><strong>Gazole</strong></td><td>${priceData.gazole !== null ? priceData.gazole + ' €/L' : 'N/D'}</td><td>${priceData.variationGazole || ''}</td></tr>
        <tr><td><strong>SP95</strong></td><td>${priceData.sp95 !== null ? priceData.sp95 + ' €/L' : 'N/D'}</td><td>${priceData.variationSp95 || ''}</td></tr>
        <tr><td><strong>Butane</strong></td><td>${priceData.butane !== null ? priceData.butane + ' €/L' : 'N/D'}</td><td>${priceData.variationButane || ''}</td></tr>
      </table>
      <p>Date arrêté: ${priceData.dateValidity || ''}</p>
    `;

    const text = `Nouveaux prix: Gazole=${priceData.gazole !== null ? priceData.gazole + ' €/L' : 'N/D'}, SP95=${priceData.sp95 !== null ? priceData.sp95 + ' €/L' : 'N/D'}, Butane=${priceData.butane !== null ? priceData.butane + ' €/L' : 'N/D'}. Date: ${priceData.date}`;

    const info = await transporter.sendMail({
      from: ALERT_EMAIL_FROM,
      to: ALERT_EMAIL_TO,
      subject,
      text,
      html
    });

    console.log('Mailer: notification envoyée', info.messageId);
    return true;
  } catch (err) {
    console.error('Mailer send error:', err.message);
    return false;
  }
}

module.exports = { sendNewPriceNotification };
