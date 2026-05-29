# CalWildlife Tracker

> Internal wildlife sighting management system for the California Department of Fish and Wildlife (CDFW)

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Architecture](#3-architecture)
4. [Features](#4-features)
5. [API Documentation](#5-api-documentation)
6. [Database Schema](#6-database-schema)
7. [Setup Instructions](#7-setup-instructions)
8. [Business Problem & Solution](#8-business-problem--solution)
9. [Known Issue & Resolution](#9-known-issue--resolution)

---

## 1. Project Overview

**CalWildlife Tracker** is a browser-based internal application developed to give California Department of Fish and Wildlife (CDFW) personnel a single, authoritative system for recording, managing, and analyzing wildlife sightings across the state's 58 counties.

The system replaces a fragmented mix of field spreadsheets and emailed forms with a validated web interface backed by a relational database. Records conform to a standardized schema—scientific name, IUCN conservation status, geographic coordinates, and observer identity—making statewide trend analysis and cross-regional reporting feasible for the first time.

### Primary Users

| Role | Primary Use |
|------|-------------|
| **Field Biologist / Field Staff** | Log sightings from surveys, trawls, and camera traps |
| **Data Coordinator** | Review submitted records, correct errors, delete duplicates |
| **Program Manager / Viewer** | Monitor population trends via the dashboard; read-only access |

---

## 2. Tech Stack

| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| Server runtime | Node.js | 20 LTS | JavaScript execution environment |
| Web framework | Express | 4.x | HTTP routing, middleware, static file serving |
| Database driver | better-sqlite3 | 11.x | Synchronous SQLite bindings with transaction support |
| Database engine | SQLite | 3.x | Embedded relational database; zero-config, file-based |
| Frontend | Vanilla JavaScript | ES2020 | SPA view logic, state management, DOM rendering |
| Charting | Chart.js | 4.4 | Responsive bar chart on the Dashboard view |
| External data | iNaturalist API | v1 | Species photographs and Wikipedia summaries |
| Environment config | dotenv | 16.x | `.env`-based port and secret management |
| CORS middleware | cors | 2.x | Cross-origin request policy for API consumers |

---

## 3. Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Browser (SPA)                               │
│                                                                     │
│  ┌────────────────┐  ┌─────────────────────┐  ┌──────────────────┐ │
│  │   Dashboard    │  │   Log a Sighting    │  │ Sightings Table  │ │
│  │  (Chart.js 4)  │  │  Form + iNat panel  │  │ Filter / CRUD    │ │
│  └───────┬────────┘  └──────────┬──────────┘  └────────┬─────────┘ │
└──────────┼────────────────────── ┼────────────────────── ┼──────────┘
           │                       │                       │
           │  fetch() — REST/JSON  │                       │
           ▼                       ▼                       ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   Express Server  (Node.js · port 3000)             │
│                                                                     │
│   Routes:  /api/species   ─────────────────────────────────────┐   │
│            /api/sightings  ────────────────────────────────────┤   │
│   Static:  /public  (index.html · embedded CSS + JS)           │   │
│                                                                 │   │
└─────────────────────────────────────────────────────────────────┼───┘
                                                                  │
                                          better-sqlite3 (sync)  │
                                                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   SQLite Database  (db/wildlife.db)                 │
│                                                                     │
│  ┌──────────────────┐  1      N  ┌───────────────────────────────┐ │
│  │     species      │◄───────────│          sightings            │ │
│  │──────────────────│            │───────────────────────────────│ │
│  │ id  PK           │            │ id  PK                        │ │
│  │ common_name      │            │ species_id  FK → species(id)  │ │
│  │ scientific_name  │            │ location                      │ │
│  │ category         │            │ county                        │ │
│  │ conservation_    │            │ lat / lng                     │ │
│  │   status         │            │ date                          │ │
│  │ inat_taxon_id    │            │ count                         │ │
│  └──────────────────┘            │ reported_by                   │ │
│                                  │ created_at                    │ │
│  ┌──────────────────┐            └───────────────────────────────┘ │
│  │      users       │                                              │
│  │──────────────────│                                              │
│  │ id  PK           │                                              │
│  │ name             │                                              │
│  │ email  UNIQUE    │                                              │
│  │ role  CHECK      │                                              │
│  │ created_at       │                                              │
│  └──────────────────┘                                              │
└─────────────────────────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────────────────┐
  │  iNaturalist API  (external · browser-to-API, no proxy)      │
  │  https://api.inaturalist.org/v1/taxa/{inat_taxon_id}         │
  │  Returns: species photo URL, Wikipedia summary               │
  └──────────────────────────────────────────────────────────────┘
         ▲
         └─── Called directly by the browser on species select;
              CDFW server is not in this request path.
```

---

## 4. Features

### Dashboard

- **Four summary stat cards** — Total Sightings, Species Tracked, Counties Covered, Most Recent Sighting date; derived live from the current dataset
- **Sightings-by-species bar chart** — Chart.js 4 bar chart sorted by frequency; chart instance is explicitly destroyed on view exit to prevent canvas memory leaks on re-entry
- **Recent activity feed** — Last five sightings in reverse chronological order, each displaying species name, IUCN conservation-status badge, location, count, and observer

### Log a Sighting

- Validated form with seven fields: Species (dropdown), Reported By, Location, County (full 58-county California dropdown), Date, Count, and Notes
- **iNaturalist integration** — selecting a species triggers a browser-side fetch to the iNaturalist taxa endpoint using the species' stored `inat_taxon_id`; the response renders the species photograph and a Wikipedia summary excerpt directly below the form
- On successful `POST`, the form resets, a timed confirmation banner appears, and the in-memory sightings array is refreshed from the API

### Sightings Table

- **Multi-field filter bar** — simultaneously filter by species, county, and date range (from / to); filter state is preserved when navigating away and back
- **Paginated results** — 10 records per page with numbered page buttons, Prev / Next controls, and an "X – Y of N" record indicator
- **Edit** — clicking ✏️ opens a centered modal dialog pre-populated with all editable fields; changes submitted via `PUT /api/sightings/:id`, and the in-memory record is updated without a full data reload
- **Delete** — clicking 🗑️ prompts for confirmation then issues `DELETE /api/sightings/:id`; the row is removed from the rendered table client-side

---

## 5. API Documentation

All endpoints return `application/json`. Successful deletes return `204 No Content`. Sighting read responses include joined species fields (`common_name`, `scientific_name`, `category`, `conservation_status`) via a SQL `JOIN`.

### Species  —  `/api/species`

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/species` | Return all species, ordered by `common_name`. Optional query param: `?category=Bird` |
| `GET` | `/api/species/:id` | Return a single species record. `404` if not found |
| `POST` | `/api/species` | Create a species. Required body fields: `common_name`, `scientific_name`, `category` |
| `PUT` | `/api/species/:id` | Partially update a species. Only supplied fields are changed (`COALESCE` pattern) |
| `DELETE` | `/api/species/:id` | Delete a species. `404` if not found; `204` on success |

### Sightings  —  `/api/sightings`

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/sightings` | Return sightings joined with species. Supports `?species_id=`, `?reported_by=`, `?county=`, `?limit=` (default 50), `?offset=` (default 0) |
| `GET` | `/api/sightings/:id` | Return a single sighting with joined species data. `404` if not found |
| `POST` | `/api/sightings` | Create a sighting. Required body fields: `species_id`, `location`, `date` |
| `PUT` | `/api/sightings/:id` | Partially update a sighting. `404` if not found |
| `DELETE` | `/api/sightings/:id` | Delete a sighting. `404` if not found; `204` on success |

### Sample Request Body — `POST /api/sightings`

```json
{
  "species_id": 1,
  "location": "Pinnacles National Park",
  "county": "San Benito",
  "lat": 36.4906,
  "lng": -121.1825,
  "date": "2026-05-05",
  "count": 3,
  "notes": "Three adults circling thermals near High Peaks Trail.",
  "reported_by": "D. Fong"
}
```

### Sample Response — `GET /api/sightings/:id`

```json
{
  "id": 1,
  "species_id": 1,
  "location": "Pinnacles National Park",
  "county": "San Benito",
  "lat": 36.4906,
  "lng": -121.1825,
  "date": "2026-04-28",
  "count": 3,
  "notes": "Three adults circling thermals near High Peaks Trail.",
  "reported_by": "Derek Fong",
  "created_at": "2026-05-05 00:00:00",
  "common_name": "California Condor",
  "scientific_name": "Gymnogyps californianus",
  "category": "Bird",
  "conservation_status": "Critically Endangered"
}
```

---

## 6. Database Schema

Foreign key enforcement is enabled on every connection: `PRAGMA foreign_keys = ON`.

### `species`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Surrogate primary key |
| `common_name` | TEXT | NOT NULL | Vernacular name (e.g., "California Condor") |
| `scientific_name` | TEXT | NOT NULL | Binomial nomenclature (e.g., "Gymnogyps californianus") |
| `category` | TEXT | NOT NULL | Taxonomic class: Bird, Mammal, Fish, Reptile, Amphibian |
| `conservation_status` | TEXT | NOT NULL, DEFAULT 'Least Concern' | IUCN Red List status |
| `inat_taxon_id` | INTEGER | — | iNaturalist taxon identifier; used to call the external taxa API |

### `sightings`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Surrogate primary key |
| `species_id` | INTEGER | NOT NULL, REFERENCES species(id) | Foreign key to `species` |
| `location` | TEXT | NOT NULL | Named area or landmark (free text) |
| `county` | TEXT | — | California county name |
| `lat` | REAL | — | Decimal latitude (WGS 84) |
| `lng` | REAL | — | Decimal longitude (WGS 84) |
| `date` | TEXT | NOT NULL | Observation date in ISO 8601 format (YYYY-MM-DD) |
| `count` | INTEGER | NOT NULL, DEFAULT 1 | Number of individuals observed |
| `notes` | TEXT | — | Behavioral observations, environmental conditions, tag data |
| `reported_by` | TEXT | — | Observer name or CDFW badge ID |
| `created_at` | TEXT | NOT NULL, DEFAULT datetime('now') | Record insertion timestamp (UTC) |

### `users`

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Surrogate primary key |
| `name` | TEXT | NOT NULL | Full legal name |
| `email` | TEXT | NOT NULL, UNIQUE | Institutional email (`@wildlife.ca.gov`) |
| `role` | TEXT | NOT NULL, CHECK IN ('admin', 'field_staff', 'viewer') | Access-control role |
| `created_at` | TEXT | NOT NULL, DEFAULT datetime('now') | Account creation timestamp (UTC) |

### Entity-Relationship Summary

```
species  ──< sightings     (one species has many sightings)
users                       (independent; used for access control)
```

---

## 7. Setup Instructions

**Prerequisites:** Node.js 20 LTS or later, npm 9 or later

```bash
# 1. Clone the repository
git clone https://github.com/<org>/calwildlife-tracker.git
cd calwildlife-tracker

# 2. Install dependencies
npm install

# 3. Configure environment (optional — defaults work out of the box)
#    Duplicate .env.example and edit PORT if needed
cp .env.example .env

# 4. Seed the database with sample California wildlife data
node db/seed.js
# Output: Database seeded: 6 species, 3 users, 15 sightings across California counties.

# 5. Start the server
node server.js
# Output: Database ready
#         CalWildlife Tracker running on http://localhost:3000
```

Open `http://localhost:3000` in a browser to access the application.

**Development mode** (file-watch auto-restart via Node.js built-in `--watch`):

```bash
npm run dev
```

**Re-seeding:** `node db/seed.js` is safe to run multiple times. It wraps all inserts in a single transaction that truncates existing rows first, making it an idempotent reset operation suitable for QA environment refresh.

---

## 8. Business Problem & Solution

### The Business Problem

CDFW regional field offices were recording wildlife sightings in an informal mix of Excel workbooks, paper survey sheets, and email attachments. This fragmented approach produced compounding operational problems:

- **No single source of truth.** The same observation could appear in three formats across two offices with differing field names, making deduplication manual and error-prone.
- **No geographic query capability.** Program managers had no way to answer "how many California Condor sightings occurred in Ventura County this quarter?" without manually aggregating files from multiple staff members.
- **Inconsistent data quality.** Free-text fields allowed misspelled scientific names, non-standard conservation status labels, and observer name variations that broke any attempt at automated roll-up.
- **Missing audit trail.** Most spreadsheets lacked a creation timestamp or a reliable observer field, making it impossible to reconstruct the chain of custody for any individual record.

### The SDLC Process

**Phase 1 — Requirements Gathering**

Structured interviews were conducted with three CDFW stakeholders: a field biologist, a regional data coordinator, and a program manager. The interviews surfaced three core workflows — submitting a sighting, reviewing the full sighting record, and monitoring species-level trends — which became the three views of the SPA. Role-based access (admin, field staff, viewer) was identified as a near-term requirement. Rather than deferred it to a future migration, a `users` table with a `CHECK` constraint on the `role` column was included in the initial schema to avoid a costly `ALTER TABLE` later.

**Phase 2 — Schema Design**

A normalized three-table schema was designed to eliminate redundancy. Species attributes (scientific name, IUCN status, iNaturalist taxon ID) are stored once in the `species` table and joined at query time, rather than copied onto every sighting record. This means a conservation-status correction requires updating one row, not hundreds. `PRAGMA foreign_keys = ON` is set on every database connection so that referential integrity is enforced at the database layer, independent of application code.

**Phase 3 — API Design**

The REST API contract was specified and reviewed before any UI work began. Designing the API first forced early resolution of questions that UI-first development would defer: What fields are required on `POST`? Should `GET /api/sightings` return joined species data or require a second round-trip? (Answer: always join, to minimize frontend complexity.) Query parameters (`species_id`, `county`, `reported_by`, `limit`, `offset`) were added to `GET /api/sightings` so both the Dashboard and the filterable Sightings Table are served by the same endpoint without divergent routes.

**Phase 4 — UI Development**

The frontend is a vanilla JavaScript SPA with no framework dependencies. This decision was deliberate: CDFW's IT environment has an existing Node.js runtime but no React or Vue build pipeline, and a framework-free codebase has a lower long-term maintenance burden and eliminates the risk of breaking changes from upstream framework upgrades. State is managed in a single plain JavaScript object. Navigation uses the URL hash so that browser back/forward buttons work without a router library. The iNaturalist API is called directly from the browser, keeping CDFW's server out of the path for third-party media and avoiding the need to proxy or cache external image URLs server-side.

**Phase 5 — Testing and Validation**

All ten API endpoints were manually exercised against representative payloads covering: the happy path, missing required fields (expected `400 Bad Request`), non-existent IDs (expected `404 Not Found`), and valid deletes (expected `204 No Content`). The seed script was written as an idempotent transaction from the start — a deliberate practice that makes environment re-initialization a single command, regardless of current database state.

---

## 9. Known Issue & Resolution

### Cascading Delete Failure on Species Records

**Discovery**

During Phase 5 testing, issuing `DELETE /api/species/:id` for any species that had associated sighting records returned the following SQLite error rather than a successful `204`:

```
SqliteError: FOREIGN KEY constraint failed
```

The delete appeared to succeed from the HTTP status perspective in early testing because `PRAGMA foreign_keys` was not yet enabled. Once foreign key enforcement was switched on globally (a required change for data integrity), all species-delete attempts failed in the seeded dataset since every species had at least one sighting.

**Root Cause**

SQLite's foreign key enforcement works as follows: when a `DELETE` is issued against a parent table (`species`), the engine checks for any rows in child tables (`sightings`) where the foreign key column (`species_id`) references the row being deleted. If any such rows exist and the foreign key declaration does not specify an `ON DELETE` action, SQLite defaults to `RESTRICT` — aborting the delete and returning a constraint error. Because the original `CREATE TABLE` statement for `sightings` used a bare `REFERENCES species(id)` clause with no action qualifier, every species delete with associated sightings was silently blocked.

**Resolution**

The issue was resolved in two coordinated steps that address correctness at both the schema layer and the application layer.

*Step 1 — Schema-level cascade rule*

The `sightings` table's foreign key declaration was updated to include `ON DELETE CASCADE`:

```sql
FOREIGN KEY (species_id) REFERENCES species(id) ON DELETE CASCADE
```

`ON DELETE CASCADE` instructs SQLite to automatically delete all `sightings` rows whose `species_id` matches the species being deleted, in the same operation, before the parent row is removed. This moves the cascading responsibility into the database engine, where it is guaranteed to execute regardless of which application layer, script, or administrative tool performs the delete.

> **Business rule note:** The decision to cascade (silently remove all dependent sightings) versus restrict (return an error and require manual reassignment) is a business-logic choice. For CDFW's use case, a species being administratively removed from the system (e.g., a duplicate entry) implies its associated records are also invalid. The `ON DELETE CASCADE` behavior was confirmed with the data coordinator stakeholder before implementation.

*Step 2 — Application-level transaction*

The `DELETE /api/species/:id` route was wrapped in an explicit `better-sqlite3` transaction:

```js
const deleteSpecies = db.transaction((id) => {
  // Cascade removes dependent sightings automatically;
  // the transaction guarantees atomicity for any future
  // constraints added to related tables.
  db.prepare('DELETE FROM species WHERE id = ?').run(id);
});

router.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT id FROM species WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Species not found' });
  deleteSpecies(req.params.id);
  res.status(204).end();
});
```

The transaction ensures that if a future schema change introduces additional constraints (e.g., a `survey_reports` table that also references `species`), the entire delete either succeeds completely or rolls back — no partial state is ever committed.

**Lesson Learned**

Foreign key enforcement should be enabled from the first line of database initialization code, not added after an initial data load. Testing without `PRAGMA foreign_keys = ON` creates a false environment where constraint violations only surface in production. Additionally, every foreign key declaration should explicitly state its `ON DELETE` action — `CASCADE`, `RESTRICT`, `SET NULL`, or `SET DEFAULT` — rather than relying on the database default, which varies by engine and is easy to misremember under deadline pressure.
