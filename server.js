require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

db.initDb();
console.log('Database ready');

app.use('/api/sightings', require('./routes/sightings'));
app.use('/api/species', require('./routes/species'));

app.listen(PORT, () => {
  console.log(`CalWildlife Tracker running on http://localhost:${PORT}`);
});
