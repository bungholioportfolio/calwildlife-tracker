'use strict';
const db = require('./database');

db.initDb();

const species = [
  {
    common_name: 'California Condor',
    scientific_name: 'Gymnogyps californianus',
    category: 'Bird',
    conservation_status: 'Critically Endangered',
    inat_taxon_id: 4849,
  },
  {
    common_name: 'Southern Sea Otter',
    scientific_name: 'Enhydra lutris nereis',
    category: 'Mammal',
    conservation_status: 'Endangered',
    inat_taxon_id: 42418,
  },
  {
    common_name: 'Delta Smelt',
    scientific_name: 'Hypomesus transpacificus',
    category: 'Fish',
    conservation_status: 'Critically Endangered',
    inat_taxon_id: 60498,
  },
  {
    common_name: 'Tule Elk',
    scientific_name: 'Cervus canadensis nannodes',
    category: 'Mammal',
    conservation_status: 'Near Threatened',
    inat_taxon_id: 494221,
  },
  {
    common_name: 'Western Snowy Plover',
    scientific_name: 'Charadrius nivosus nivosus',
    category: 'Bird',
    conservation_status: 'Near Threatened',
    inat_taxon_id: 21259,
  },
  {
    common_name: 'California Golden Trout',
    scientific_name: 'Oncorhynchus aguabonita',
    category: 'Fish',
    conservation_status: 'Vulnerable',
    inat_taxon_id: 60555,
  },
];

const users = [
  { name: 'Maria Santos',  email: 'msantos@wildlife.ca.gov', role: 'admin' },
  { name: 'Derek Fong',    email: 'dfong@wildlife.ca.gov',   role: 'field_staff' },
  { name: 'Priya Nair',    email: 'pnair@wildlife.ca.gov',   role: 'viewer' },
];

const seedAll = db.transaction(() => {
  // Clear in FK-safe order
  db.prepare('DELETE FROM sightings').run();
  db.prepare('DELETE FROM users').run();
  db.prepare('DELETE FROM species').run();

  const insertSpecies = db.prepare(`
    INSERT INTO species (common_name, scientific_name, category, conservation_status, inat_taxon_id)
    VALUES (@common_name, @scientific_name, @category, @conservation_status, @inat_taxon_id)
  `);
  for (const s of species) insertSpecies.run(s);

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, role) VALUES (@name, @email, @role)
  `);
  for (const u of users) insertUser.run(u);

  const byName = Object.fromEntries(
    db.prepare('SELECT id, common_name FROM species').all().map(s => [s.common_name, s.id])
  );

  const sightings = [
    // California Condor — 3 sightings
    {
      species_id:  byName['California Condor'],
      location:    'Pinnacles National Park',
      county:      'San Benito',
      lat:         36.4906, lng: -121.1825,
      date:        '2026-04-28',
      count:       3,
      notes:       'Three adults circling thermals near High Peaks Trail.',
      reported_by: 'Derek Fong',
    },
    {
      species_id:  byName['California Condor'],
      location:    'Sespe Wilderness, Los Padres National Forest',
      county:      'Ventura',
      lat:         34.5653, lng: -118.9728,
      date:        '2026-04-15',
      count:       2,
      notes:       'Pair observed near condor release site; both tagged.',
      reported_by: 'Maria Santos',
    },
    {
      species_id:  byName['California Condor'],
      location:    'Bitter Creek National Wildlife Refuge',
      county:      'Kern',
      lat:         34.9489, lng: -119.5437,
      date:        '2026-03-22',
      count:       5,
      notes:       'Five individuals foraging on cattle carcass; two juveniles.',
      reported_by: 'Derek Fong',
    },

    // Southern Sea Otter — 3 sightings
    {
      species_id:  byName['Southern Sea Otter'],
      location:    'Elkhorn Slough, Moss Landing',
      county:      'Monterey',
      lat:         36.8128, lng: -121.7885,
      date:        '2026-04-30',
      count:       12,
      notes:       'Raft of 12 observed; two pups present, one nursing.',
      reported_by: 'Derek Fong',
    },
    {
      species_id:  byName['Southern Sea Otter'],
      location:    'Morro Bay State Park',
      county:      'San Luis Obispo',
      lat:         35.3669, lng: -120.8522,
      date:        '2026-04-10',
      count:       6,
      notes:       'Six individuals in the estuary mouth; one wrapped in kelp.',
      reported_by: 'Priya Nair',
    },
    {
      species_id:  byName['Southern Sea Otter'],
      location:    'Pillar Point Harbor, Half Moon Bay',
      county:      'San Mateo',
      lat:         37.4953, lng: -122.4981,
      date:        '2026-03-05',
      count:       1,
      notes:       'Single adult, unusual occurrence this far north; no tags visible.',
      reported_by: 'Maria Santos',
    },

    // Delta Smelt — 2 sightings (trawl surveys)
    {
      species_id:  byName['Delta Smelt'],
      location:    'Cache Slough Complex',
      county:      'Solano',
      lat:         38.1826, lng: -121.6583,
      date:        '2026-02-18',
      count:       14,
      notes:       'CDFW trawl survey: 14 individuals in sample; water temp 12°C.',
      reported_by: 'Maria Santos',
    },
    {
      species_id:  byName['Delta Smelt'],
      location:    'Sacramento River at Hood',
      county:      'Sacramento',
      lat:         38.3705, lng: -121.5226,
      date:        '2026-01-30',
      count:       7,
      notes:       'Mid-water trawl survey; turbidity 45 NTU, salinity 0.3 ppt.',
      reported_by: 'Derek Fong',
    },

    // Tule Elk — 3 sightings
    {
      species_id:  byName['Tule Elk'],
      location:    'Point Reyes National Seashore, Tomales Point',
      county:      'Marin',
      lat:         38.1857, lng: -122.9700,
      date:        '2026-05-04',
      count:       47,
      notes:       'Full herd count during morning aerial survey; 9 calves observed.',
      reported_by: 'Maria Santos',
    },
    {
      species_id:  byName['Tule Elk'],
      location:    'Owens Valley, Bishop',
      county:      'Inyo',
      lat:         37.3635, lng: -118.3956,
      date:        '2026-04-20',
      count:       23,
      notes:       'Herd grazing near river bottom; bulls still in velvet.',
      reported_by: 'Derek Fong',
    },
    {
      species_id:  byName['Tule Elk'],
      location:    'Cache Creek Natural Area',
      county:      'Lake',
      lat:         39.0217, lng: -122.3614,
      date:        '2026-03-14',
      count:       8,
      notes:       'Small bachelor group; one bull estimated 5x5 antler configuration.',
      reported_by: 'Priya Nair',
    },

    // Western Snowy Plover — 3 sightings
    {
      species_id:  byName['Western Snowy Plover'],
      location:    'Bodega Bay, Doran Beach',
      county:      'Sonoma',
      lat:         38.3195, lng: -123.0559,
      date:        '2026-04-25',
      count:       18,
      notes:       'Nesting season survey; 6 active scrapes identified with flagging.',
      reported_by: 'Derek Fong',
    },
    {
      species_id:  byName['Western Snowy Plover'],
      location:    'Clam Beach County Park',
      county:      'Humboldt',
      lat:         40.9398, lng: -124.1061,
      date:        '2026-04-12',
      count:       9,
      notes:       'Nine adults; beach posted for nesting buffer. Predator (raven) noted nearby.',
      reported_by: 'Maria Santos',
    },
    // California Golden Trout — 2 sightings
    {
      species_id:  byName['California Golden Trout'],
      location:    'Golden Trout Creek, Inyo National Forest',
      county:      'Tulare',
      lat:         36.3721, lng: -118.2456,
      date:        '2026-05-01',
      count:       34,
      notes:       'Electrofishing survey reach: 34 individuals, avg. 18 cm FL; no brook trout detected.',
      reported_by: 'Derek Fong',
    },
    {
      species_id:  byName['California Golden Trout'],
      location:    'South Fork Kern River, Kern Plateau',
      county:      'Kern',
      lat:         35.9218, lng: -118.4137,
      date:        '2026-04-05',
      count:       21,
      notes:       'Visual snorkel survey; 21 adults in 200m reach; water clarity excellent.',
      reported_by: 'Maria Santos',
    },
  ];

  const insertSighting = db.prepare(`
    INSERT INTO sightings (species_id, location, county, lat, lng, date, count, notes, reported_by)
    VALUES (@species_id, @location, @county, @lat, @lng, @date, @count, @notes, @reported_by)
  `);
  for (const s of sightings) insertSighting.run(s);
});

seedAll();

const counts = db.prepare(`
  SELECT
    (SELECT COUNT(*) FROM species)  AS species,
    (SELECT COUNT(*) FROM users)    AS users,
    (SELECT COUNT(*) FROM sightings) AS sightings
`).get();

console.log(
  `Database seeded: ${counts.species} species, ${counts.users} users, ${counts.sightings} sightings across California counties.`
);
