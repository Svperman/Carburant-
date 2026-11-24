const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
  constructor() {
    this.db = null;
    this.dbPath = path.join(__dirname, '../data/carburant.db');
  }

  init() {
    // Promesse résolue quand les tables existent et que l'historique des prix
    // est chargé : la première vérification des prix l'attend (sinon, au réveil
    // du serveur, le mois en cours paraissait « nouveau » et les notifications
    // repartaient)
    this.pricesReady = new Promise(resolve => {
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          console.error('❌ Erreur connexion DB:', err);
          resolve();
          return;
        }

        console.log('✅ Base de données connectée');
        // serialize : les requêtes s'exécutent dans l'ordre
        // (création des tables avant l'ajout de colonnes)
        this.db.serialize(() => {
          this.createTables();
          this.seedPriceHistory(resolve);
        });
      });
    });
  }

  createTables() {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS prices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        gazole REAL,
        sp95 REAL,
        butane REAL,
        gazole_prev REAL,
        sp95_prev REAL,
        butane_prev REAL,
        variation_gazole TEXT,
        variation_sp95 TEXT,
        variation_butane TEXT,
        date_validity TEXT,
        error_message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('❌ Erreur table prices:', err);
      } else {
        console.log('✅ Table "prices" prête');
      }
    });

    this.db.run(`
      CREATE TABLE IF NOT EXISTS stations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        station_id TEXT UNIQUE NOT NULL,
        name TEXT,
        brand TEXT,
        address TEXT,
        postal_code TEXT,
        city TEXT,
        latitude REAL,
        longitude REAL,
        gazole REAL,
        sp95 REAL,
        sp98 REAL,
        e10 REAL,
        gpl REAL,
        opening_hours TEXT,
        source TEXT,
        source_id TEXT,
        fuels_estimated INTEGER DEFAULT 0,
        last_update TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('❌ Erreur table stations:', err);
      } else {
        console.log('✅ Table "stations" prête');
      }
    });

    // Anciennes bases : ajoute les colonnes manquantes (sans toucher aux données)
    [
      'brand TEXT',
      'opening_hours TEXT',
      'source TEXT',
      'source_id TEXT',
      // 1 = carburants non renseignés dans OSM, Gazole + SP95 mis par défaut
      'fuels_estimated INTEGER DEFAULT 0',
    ].forEach((definition) => {
      const column = definition.split(' ')[0];
      this.db.run(`ALTER TABLE stations ADD COLUMN ${definition}`, (err) => {
        if (err && !/duplicate column/i.test(err.message)) {
          console.error(`❌ Erreur ajout colonne stations.${column}:`, err.message);
        }
      });
    });
        this.db.run(`
      CREATE TABLE IF NOT EXISTS station_prices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        station_id TEXT UNIQUE NOT NULL,
        government_station_id TEXT,
        gazole REAL,
        sp95 REAL,
        sp98 REAL,
        e10 REAL,
        gpl REAL,
        updated_at TEXT,
        source TEXT DEFAULT 'Prix carburants gouvernement'
      )
    `, (err) => {
      if (err) {
        console.error('❌ Erreur table station_prices:', err);
      } else {
        console.log('✅ Table "station_prices" prête');
      }
    });
  }

  /**
   * Ajoute en base l'historique de data/price-history.json
   * pour les mois qui n'y sont pas encore (ne remplace jamais un relevé existant).
   */
  seedPriceHistory(done = () => {}) {
    let history = [];
    try {
      history = require('../data/price-history.json').prices || [];
    } catch {
      done();
      return;
    }

    this.db.all(`SELECT date_validity FROM prices`, (err, rows) => {
      if (err) {
        console.error('❌ Lecture historique des prix :', err.message);
        done();
        return;
      }
      const inserts = [];

      const existing = new Set((rows || []).map(row => row.date_validity));
      let previous = null;
      let added = 0;

      for (const entry of history) {
        const [year, month] = entry.month.split('-');
        const dateValidity = `01/${month}/${year}`;

        if (!existing.has(dateValidity)) {
          const variation = (value, prev) => {
            if (prev === null || prev === undefined) return '';
            if (value - prev > 0.001) return '▲ hausse';
            if (value - prev < -0.001) return '▼ baisse';
            return '= stable';
          };

          inserts.push(this.addPrice({
            date: `${year}-${month}-01`,
            gazole: entry.gazole,
            sp95: entry.sp95,
            butane: entry.butane,
            gazolePrev: previous?.gazole ?? null,
            sp95Prev: previous?.sp95 ?? null,
            butanePrev: previous?.butane ?? null,
            variationGazole: variation(entry.gazole, previous?.gazole),
            variationSp95: variation(entry.sp95, previous?.sp95),
            variationButane: variation(entry.butane, previous?.butane),
            dateValidity,
            errorMessage: null,
          }).catch(error =>
            console.error(`❌ Historique ${entry.month} :`, error.message)
          ));
          added++;
        }

        previous = entry;
      }

      Promise.all(inserts).then(() => {
        if (added > 0) {
          console.log(`✅ Historique des prix : ${added} mois ajoutés`);
        }
        done();
      });
    });
  }

  /**
   * Un relevé par mois (le plus récent si plusieurs), du plus ancien au plus récent.
   */
  getPriceHistory() {
    return new Promise((resolve, reject) => {
      this.db.all(
        `SELECT * FROM prices
         WHERE gazole IS NOT NULL AND sp95 IS NOT NULL
         ORDER BY id ASC`,
        (err, rows) => {
          if (err) return reject(err);

          // "01/10/2026" → "2026-10" ; à défaut on prend la date du relevé
          const monthOf = row => {
            const match = (row.date_validity || '').match(/^\d{2}\/(\d{2})\/(\d{4})$/);
            return match ? `${match[2]}-${match[1]}` : (row.date || '').slice(0, 7);
          };

          const byMonth = new Map();
          for (const row of rows || []) {
            byMonth.set(monthOf(row), row);
          }

          resolve(
            [...byMonth.entries()]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([month, row]) => ({
                month,
                gazole: row.gazole,
                sp95: row.sp95,
                butane: row.butane,
              }))
          );
        }
      );
    });
  }

  addPrice(priceData) {
    return new Promise((resolve, reject) => {
      const {
        date,
        gazole,
        sp95,
        butane,
        gazolePrev,
        sp95Prev,
        butanePrev,
        variationGazole,
        variationSp95,
        variationButane,
        dateValidity,
        errorMessage
      } = priceData;

      this.db.run(
        `INSERT INTO prices (
          date, gazole, sp95, butane,
          gazole_prev, sp95_prev, butane_prev,
          variation_gazole, variation_sp95, variation_butane,
          date_validity, error_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          date,
          gazole,
          sp95,
          butane,
          gazolePrev,
          sp95Prev,
          butanePrev,
          variationGazole,
          variationSp95,
          variationButane,
          dateValidity,
          errorMessage
        ],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });
  }

  getPrices() {
    return new Promise((resolve, reject) => {
      this.db.all(
        `SELECT * FROM prices ORDER BY date DESC, id DESC LIMIT 100`,
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows || []);
        }
      );
    });
  }

  getLatestPrice() {
    return new Promise((resolve, reject) => {
      this.db.get(
        // On ignore les lignes d'erreur (prix vides) pour toujours renvoyer
        // le dernier relevé valide.
        `SELECT * FROM prices
         WHERE gazole IS NOT NULL AND sp95 IS NOT NULL
         ORDER BY date DESC, id DESC LIMIT 1`,
        (err, row) => {
          if (err) reject(err);
          else resolve(row || null);
        }
      );
    });
  }

  upsertStation(station) {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO stations (
          station_id,
          name,
          brand,
          address,
          postal_code,
          city,
          latitude,
          longitude,
          gazole,
          sp95,
          sp98,
          e10,
          gpl,
          opening_hours,
          source,
          source_id,
          fuels_estimated,
          last_update,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)

        ON CONFLICT(station_id) DO UPDATE SET
          name = excluded.name,
          brand = excluded.brand,
          address = excluded.address,
          postal_code = excluded.postal_code,
          city = excluded.city,
          latitude = excluded.latitude,
          longitude = excluded.longitude,
          gazole = excluded.gazole,
          sp95 = excluded.sp95,
          sp98 = excluded.sp98,
          e10 = excluded.e10,
          gpl = excluded.gpl,
          opening_hours = excluded.opening_hours,
          source = excluded.source,
          source_id = excluded.source_id,
          fuels_estimated = excluded.fuels_estimated,
          last_update = excluded.last_update,
          updated_at = CURRENT_TIMESTAMP
      `;

      this.db.run(
        sql,
        [
          station.stationId,
          station.name,
          station.brand,
          station.address,
          station.postalCode,
          station.city,
          station.latitude,
          station.longitude,
          station.fuels?.Gazole ?? null,
          station.fuels?.SP95 ?? null,
          station.fuels?.SP98 ?? null,
          station.fuels?.E10 ?? null,
          station.fuels?.GPL ?? null,
          station.openingHours,
          station.source,
          station.sourceId,
          station.fuelsEstimated ? 1 : 0,
          station.lastUpdate
        ],
        function(err) {
          if (err) {
            console.error("Erreur upsertStation :", err);
            reject(err);
          } else {
            resolve(this);
          }
        }
      );
    });
  }


  getStations() {
    return new Promise((resolve, reject) => {
      this.db.all(
        `SELECT * FROM stations ORDER BY city ASC, name ASC`,
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows || []);
        }
      );
    });
  }

  getStation(stationId) {
    return new Promise((resolve, reject) => {
      this.db.get(
        `SELECT * FROM stations WHERE station_id = ?`,
        [stationId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row || null);
        }
      );
    });
  }

  getStationCount() {
    return new Promise((resolve, reject) => {
      this.db.get(
        `SELECT COUNT(*) AS count FROM stations`,
        (err, row) => {
          if (err) reject(err);
          else resolve(row ? row.count : 0);
        }
      );
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        resolve();
        return;
      }

      this.db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}

module.exports = Database;
