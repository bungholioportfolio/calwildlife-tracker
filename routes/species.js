'use strict';
const express = require('express');
const db = require('../db/database');

const router = express.Router();

router.get('/', (req, res) => {
  const { category } = req.query;
  let query = 'SELECT * FROM species';
  const params = [];
  if (category) { query += ' WHERE category = ?'; params.push(category); }
  query += ' ORDER BY common_name';
  res.json(db.prepare(query).all(...params));
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM species WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Species not found' });
  res.json(row);
});

router.post('/', (req, res) => {
  const { common_name, scientific_name, category, conservation_status, inat_taxon_id } = req.body;
  if (!common_name || !scientific_name || !category) {
    return res.status(400).json({ error: 'common_name, scientific_name, and category are required' });
  }
  const result = db.prepare(`
    INSERT INTO species (common_name, scientific_name, category, conservation_status, inat_taxon_id)
    VALUES (?, ?, ?, ?, ?)
  `).run(common_name, scientific_name, category, conservation_status ?? 'Least Concern', inat_taxon_id ?? null);

  res.status(201).json(db.prepare('SELECT * FROM species WHERE id = ?').get(result.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT id FROM species WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Species not found' });

  const { common_name, scientific_name, category, conservation_status, inat_taxon_id } = req.body;
  db.prepare(`
    UPDATE species SET
      common_name         = COALESCE(?, common_name),
      scientific_name     = COALESCE(?, scientific_name),
      category            = COALESCE(?, category),
      conservation_status = COALESCE(?, conservation_status),
      inat_taxon_id       = COALESCE(?, inat_taxon_id)
    WHERE id = ?
  `).run(common_name, scientific_name, category, conservation_status, inat_taxon_id, req.params.id);

  res.json(db.prepare('SELECT * FROM species WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM species WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Species not found' });
  res.status(204).end();
});

module.exports = router;
