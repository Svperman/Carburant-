const nodemailer = require('nodemailer');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = process.env.SMTP_PORT;
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const ALERT_EMAIL_TO = process.env.ALERT_EMAIL_TO; // recipient
const ALERT_EMAIL_FROM = process.env.ALERT_EMAIL_FROM || process.env.SMTP_USER;

let transporter = null;

function initTransporter() {
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !ALERT_EMAIL_TO) {
    console.log('Mailer: SMTP non configuré. Notifications par email désactivées.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT, 10),
    secure: parseInt(SMTP_PORT, 10) === 465,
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
    if (!transporter) return { success: false, error: 'SMTP non configuré' };

    const recipients = (ALERT_EMAIL_TO || '')
      .split(',')
      .map(e => e.trim())
      .filter(Boolean);

    if (recipients.length === 0) {
      console.log('Mailer: aucun destinataire configuré dans ALERT_EMAIL_TO');
      return { success: false, error: 'Aucun destinataire' };
    }

    const subject = `⛽ Nouveaux prix carburant La Réunion — Gazole ${priceData.gazole !== null ? priceData.gazole + ' €/L' : 'N/D'}`;

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #667eea; margin-top: 0;">⛽ Nouveaux prix des carburants à La Réunion</h2>
        <p style="color: #666;">Arrêté préfectoral en vigueur depuis le : <strong>${priceData.dateValidity || priceData.date}</strong></p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <thead>
            <tr style="background-color: #f7f9fc;">
              <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Carburant</th>
              <th style="padding: 10px; border: 1px solid #ddd; text-align: right;">Prix Plafonné</th>
              <th style="padding: 10px; border: 1px solid #ddd; text-align: center;">Tendance</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;"><strong>Gazole</strong></td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold; color: #333;">${priceData.gazole !== null ? priceData.gazole + ' € / L' : 'N/D'}</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: center; color: ${priceData.variationGazole?.includes('hausse') ? '#e74c3c' : priceData.variationGazole?.includes('baisse') ? '#27ae60' : '#7f8c8d'};">${priceData.variationGazole || '-'}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;"><strong>SP95</strong></td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold; color: #333;">${priceData.sp95 !== null ? priceData.sp95 + ' € / L' : 'N/D'}</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: center; color: ${priceData.variationSp95?.includes('hausse') ? '#e74c3c' : priceData.variationSp95?.includes('baisse') ? '#27ae60' : '#7f8c8d'};">${priceData.variationSp95 || '-'}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;"><strong>Gaz Butane (12,5 kg)</strong></td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold; color: #333;">${priceData.butane !== null ? priceData.butane + ' €' : 'N/D'}</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: center; color: ${priceData.variationButane?.includes('hausse') ? '#e74c3c' : priceData.variationButane?.includes('baisse') ? '#27ae60' : '#7f8c8d'};">${priceData.variationButane || '-'}</td>
            </tr>
          </tbody>
        </table>
        <p style="font-size: 0.85rem; color: #999; margin-bottom: 0;">Notification automatique générée par Carburant Tracker (La Réunion 974).</p>
      </div>
    `;

    const text = `Nouveaux prix La Réunion: Gazole=${priceData.gazole} €/L (${priceData.variationGazole}), SP95=${priceData.sp95} €/L (${priceData.variationSp95}), Butane=${priceData.butane} € (${priceData.variationButane}). Date de validité: ${priceData.dateValidity || priceData.date}`;

    const info = await transporter.sendMail({
      from: ALERT_EMAIL_FROM,
      to: recipients.join(', '),
      subject,
      text,
      html
    });

    console.log(`📧 Mailer: notification envoyée avec succès à [${recipients.join(', ')}], id:`, info.messageId);
    return { success: true, messageId: info.messageId, recipient: recipients.join(', ') };
  } catch (err) {
    console.error('❌ Mailer send error:', err.message);
    return { success: false, error: err.message };
  }
}

module.exports = {
  sendNewPriceNotification
};

