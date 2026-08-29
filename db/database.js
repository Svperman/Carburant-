const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
  constructor() {
    this.db = null;
    this.dbPath = path.join(__dirname, '../data/carburant.db');
  }

  init() {
    this.db = new sqlite3.Database(this.dbPath, (err) => {
      if (err) {
        console.error('❌ Erreur connexion DB:', err);
      } else {
        console.log('✅ Base de données connectée');
        this.createTables();
      }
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
    `);
    console.log('✅ Table "prices" prête');
  }

  addPrice(priceData) {
    return new Promise((resolve, reject) => {
      const {
        date, gazole, sp95, butane,
        gazolePrev, sp95Prev, butanePrev,
        variationGazole, variationSp95, variationButane,
        dateValidity, errorMessage
      } = priceData;

      this.db.run(
        `INSERT INTO prices (
          date, gazole, sp95, butane,
          gazole_prev, sp95_prev, butane_prev,
          variation_gazole, variation_sp95, variation_butane,
          date_validity, error_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [date, gazole, sp95, butane, gazolePrev, sp95Prev, butanePrev,
         variationGazole, variationSp95, variationButane, dateValidity, errorMessage],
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
        `SELECT * FROM prices ORDER BY date DESC LIMIT 100`,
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
        `SELECT * FROM prices ORDER BY date DESC LIMIT 1`,
        (err, row) => {
          if (err) reject(err);
          else resolve(row || null);
        }
      );
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      } else {
        resolve();
      }
    });
  }
}

module.exports = Database;
