'use strict';
const express = require('express');
const db = require('../db/database');

const router = express.Router();

const sightingWithSpecies = `
  SELECT s.*, sp.common_name, sp.scientific_name, sp.category, sp.conservation_status
  FROM sightings s
  JOIN species sp ON s.species_id = sp.id
`;

router.get('/', (req, res) => {
  const { species_id, reported_by, county, limit = 50, offset = 0 } = req.query;
  let query = sightingWithSpecies;
  const params = [];
  const conditions = [];

  if (species_id)   { conditions.push('s.species_id = ?');          params.push(species_id); }
  if (reported_by)  { conditions.push('s.reported_by LIKE ?');       params.push(`%${reported_by}%`); }
  if (county)       { conditions.push('s.county LIKE ?');            params.push(`%${county}%`); }
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');

  query += ' ORDER BY s.date DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  res.json(db.prepare(query).all(...params));
});

router.get('/:id', (req, res) => {
  const row = db.prepare(sightingWithSpecies + ' WHERE s.id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Sighting not found' });
  res.json(row);
});

router.post('/', (req, res) => {
  const { species_id, location, county, lat, lng, date, count, notes, reported_by } = req.body;
  if (!species_id || !location || !date) {
    return res.status(400).json({ error: 'species_id, location, and date are required' });
  }
  const result = db.prepare(`
    INSERT INTO sightings (species_id, location, county, lat, lng, date, count, notes, reported_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(species_id, location, county ?? null, lat ?? null, lng ?? null, date, count ?? 1, notes ?? null, reported_by ?? null);

  res.status(201).json(db.prepare(sightingWithSpecies + ' WHERE s.id = ?').get(result.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT id FROM sightings WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Sighting not found' });

  const { species_id, location, county, lat, lng, date, count, notes, reported_by } = req.body;
  db.prepare(`
    UPDATE sightings SET
      species_id  = COALESCE(?, species_id),
      location    = COALESCE(?, location),
      county      = COALESCE(?, county),
      lat         = COALESCE(?, lat),
      lng         = COALESCE(?, lng),
      date        = COALESCE(?, date),
      count       = COALESCE(?, count),
      notes       = COALESCE(?, notes),
      reported_by = COALESCE(?, reported_by)
    WHERE id = ?
  `).run(species_id, location, county, lat, lng, date, count, notes, reported_by, req.params.id);

  res.json(db.prepare(sightingWithSpecies + ' WHERE s.id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM sightings WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Sighting not found' });
  res.status(204).end();
});

module.exports = router;
