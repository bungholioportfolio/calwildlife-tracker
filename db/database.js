'use strict';
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'wildlife.db'));

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS species (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      common_name         TEXT NOT NULL,
      scientific_name     TEXT NOT NULL,
      category            TEXT NOT NULL,
      conservation_status TEXT NOT NULL DEFAULT 'Least Concern',
      inat_taxon_id       INTEGER
    );

    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      email      TEXT NOT NULL UNIQUE,
      role       TEXT NOT NULL CHECK(role IN ('admin', 'field_staff', 'viewer')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sightings (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      species_id  INTEGER NOT NULL,
      location    TEXT NOT NULL,
      county      TEXT,
      lat         REAL,
      lng         REAL,
      date        TEXT NOT NULL,
      count       INTEGER NOT NULL DEFAULT 1,
      notes       TEXT,
      reported_by TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (species_id) REFERENCES species(id)
    );
  `);
}

db.initDb = initDb;
module.exports = db;
