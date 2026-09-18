const { Expo } = require('expo-server-sdk');

const expo = new Expo();

async function sendPricePushNotification(db, priceData) {
  try {
    const rows = await new Promise((resolve, reject) => {
      db.db.all(
        'SELECT token FROM push_tokens',
        [],
        (error, rows) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(rows);
        }
      );
    });

    if (!rows || rows.length === 0) {
      console.log('ℹ️ Aucun token Expo enregistré.');
      return;
    }

    const messages = [];

    for (const row of rows) {
      if (!Expo.isExpoPushToken(row.token)) {
        console.log(`⚠️ Token Expo invalide ignoré : ${row.token}`);
        continue;
      }

      messages.push({
        to: row.token,
        sound: 'default',
        title: 'Prix du carburant mis à jour',
        body: `Gazole : ${priceData.gazole} €/L • Super : ${priceData.sp95} €/L • Butane : ${priceData.butane ?? '-'} €`,
        data: {
          type: 'fuel_price_update',
        },
      });
    }

    if (messages.length === 0) {
      console.log('ℹ️ Aucun token Expo valide.');
      return;
    }

    const chunks = expo.chunkPushNotifications(messages);

    for (const chunk of chunks) {
      const tickets = await expo.sendPushNotificationsAsync(chunk);

      console.log('📲 Notifications push envoyées :', tickets);

      tickets.forEach((ticket, index) => {
        const message = chunk[index];

        if (
          ticket.status === 'error' &&
          ticket.details?.error === 'DeviceNotRegistered'
        ) {
          db.db.run(
            'DELETE FROM push_tokens WHERE token = ?',
            [message.to],
            (error) => {
              if (error) {
                console.error(
                  '❌ Impossible de supprimer le token invalide :',
                  error.message
                );
              } else {
                console.log(
                  '🗑️ Token Expo invalide supprimé de la base.'
                );
              }
            }
          );
        }
      });
    }
  } catch (error) {
    console.error(
      '❌ Erreur notification push :',
      error.message
    );
  }
}

module.exports = {
  sendPricePushNotification,
};