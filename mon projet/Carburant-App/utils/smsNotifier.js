const axios = require('axios');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const SMS_PROVIDER = process.env.SMS_PROVIDER; // 'twilio', 'free_mobile', ou 'webhook'

// Configuration Twilio
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER;
const ALERT_SMS_TO = process.env.ALERT_SMS_TO; // Numéro(s) séparés par virgule, ex: +262692000000

// Configuration Free Mobile (service gratuit pour les abonnés Free)
const FREE_MOBILE_USER = process.env.FREE_MOBILE_USER;
const FREE_MOBILE_PASS = process.env.FREE_MOBILE_PASS;

// Configuration Webhook personnalisé
const SMS_WEBHOOK_URL = process.env.SMS_WEBHOOK_URL;

/**
 * Envoie une notification SMS selon le fournisseur configuré dans .env.
 */
async function sendPriceSms(priceData) {
  if (!SMS_PROVIDER) {
    console.log('📱 SMS: Aucun fournisseur configuré (SMS_PROVIDER non défini dans .env).');
    return { success: false, reason: 'SMS non configuré' };
  }

  const message = `⛽ Carburant Réunion (${priceData.dateValidity || priceData.date}):\n` +
    `• Gazole: ${priceData.gazole} €/L (${priceData.variationGazole})\n` +
    `• SP95: ${priceData.sp95} €/L (${priceData.variationSp95})\n` +
    `• Butane: ${priceData.butane} € (${priceData.variationButane})`;

  try {
    if (SMS_PROVIDER === 'twilio') {
      return await sendViaTwilio(message);
    } else if (SMS_PROVIDER === 'free_mobile') {
      return await sendViaFreeMobile(message);
    } else if (SMS_PROVIDER === 'webhook') {
      return await sendViaWebhook(message, priceData);
    } else {
      console.warn(`SMS: Fournisseur inconnu "${SMS_PROVIDER}"`);
      return { success: false, error: 'Fournisseur inconnu' };
    }
  } catch (error) {
    console.error('❌ Erreur envoi SMS:', error.response?.data || error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Envoi SMS via Twilio API REST (directement avec axios, sans package supplémentaire).
 */
async function sendViaTwilio(message) {
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_NUMBER || !ALERT_SMS_TO) {
    console.warn('SMS Twilio: identifiants incomplets dans .env');
    return { success: false, error: 'Identifiants Twilio incomplets' };
  }

  const numbers = ALERT_SMS_TO.split(',').map(n => n.trim()).filter(Boolean);
  const results = [];

  const authHeader = 'Basic ' + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64');
  const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`;

  for (const to of numbers) {
    const params = new URLSearchParams();
    params.append('From', TWILIO_FROM_NUMBER);
    params.append('To', to);
    params.append('Body', message);

    const response = await axios.post(url, params.toString(), {
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    console.log(`📱 SMS envoyé à ${to} via Twilio, SID: ${response.data.sid}`);
    results.push({ to, sid: response.data.sid });
  }

  return { success: true, results };
}

/**
 * Envoi SMS via l'API Free Mobile (gratuit pour les abonnés Free).
 */
async function sendViaFreeMobile(message) {
  if (!FREE_MOBILE_USER || !FREE_MOBILE_PASS) {
    console.warn('SMS Free Mobile: FREE_MOBILE_USER ou FREE_MOBILE_PASS manquant.');
    return { success: false, error: 'Identifiants Free Mobile manquants' };
  }

  const url = `https://smsapi.free-mobile.fr/sendmsg`;
  await axios.get(url, {
    params: {
      user: FREE_MOBILE_USER,
      pass: FREE_MOBILE_PASS,
      msg: message
    }
  });

  console.log('📱 SMS envoyé avec succès via Free Mobile');
  return { success: true };
}

/**
 * Envoi SMS via un webhook générique (ex: Zapier, Make, IFTTT).
 */
async function sendViaWebhook(message, priceData) {
  if (!SMS_WEBHOOK_URL) {
    return { success: false, error: 'SMS_WEBHOOK_URL non défini' };
  }

  await axios.post(SMS_WEBHOOK_URL, {
    message,
    priceData,
    recipients: ALERT_SMS_TO
  });

  console.log('📱 Notification SMS déclenchée via webhook');
  return { success: true };
}

module.exports = {
  sendPriceSms
};

