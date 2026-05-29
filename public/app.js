const API = '';

let allSpecies = [];
let sightings = [];

// ── Bootstrap ──────────────────────────────────────────────────────────────

async function init() {
  allSpecies = await fetchJSON('/api/species');
  populateSpeciesSelects();
  await loadSightings();
}

async function fetchJSON(url, opts) {
  const res = await fetch(API + url, opts);
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return null;
  return res.json();
}

// ── Species selects ────────────────────────────────────────────────────────

function populateSpeciesSelects() {
  const filterSel = document.getElementById('filterSpecies');
  const formSel = document.getElementById('formSpecies');

  allSpecies.forEach(s => {
    filterSel.insertAdjacentHTML('beforeend',
      `<option value="${s.id}">${s.common_name}</option>`);
    formSel.insertAdjacentHTML('beforeend',
      `<option value="${s.id}">${s.common_name} — ${s.scientific_name}</option>`);
  });
}

// ── Load & render sightings ────────────────────────────────────────────────

async function loadSightings() {
  const observer = document.getElementById('filterObserver').value.trim();
  const speciesId = document.getElementById('filterSpecies').value;
  const params = new URLSearchParams({ limit: 100 });
  if (observer) params.set('observer', observer);
  if (speciesId) params.set('species_id', speciesId);

  sightings = await fetchJSON(`/api/sightings?${params}`);
  renderSightings(sightings);
  updateStats(sightings);
}

function renderSightings(list) {
  const el = document.getElementById('sightingsList');
  if (!list.length) { el.innerHTML = '<p class="loading">No sightings found.</p>'; return; }

  el.innerHTML = list.map(s => {
    const cat = s.category?.toLowerCase() || 'other';
    const date = new Date(s.sighted_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
    const statusCls = s.conservation_status?.includes('Critically') ? 'status-critical'
      : s.conservation_status?.includes('Endangered') ? 'status-endangered'
      : s.conservation_status?.includes('Vulnerable') ? 'status-vulnerable' : '';
    const coords = s.latitude && s.longitude
      ? `<a href="https://maps.google.com/?q=${s.latitude},${s.longitude}" target="_blank" rel="noopener">${s.latitude.toFixed(4)}, ${s.longitude.toFixed(4)}</a>` : '';

    return `
      <div class="card" data-id="${s.id}">
        <div>
          <div class="card-species">
            ${s.common_name}
            <span class="badge badge-${cat}">${s.category}</span>
            ${s.conservation_status ? `<span class="badge ${statusCls}" style="font-style:normal">${s.conservation_status}</span>` : ''}
          </div>
          <div class="card-sci">${s.scientific_name}</div>
          <div class="card-meta">
            📅 ${date} &nbsp;·&nbsp; 👤 ${s.observer} &nbsp;·&nbsp; 📍 ${s.location}
            ${coords ? `&nbsp;·&nbsp; 🗺 ${coords}` : ''}
            &nbsp;·&nbsp; Count: <strong>${s.count}</strong>
          </div>
          ${s.notes ? `<div class="card-notes">📝 ${s.notes}</div>` : ''}
        </div>
        <div class="card-actions">
          <button class="btn-icon edit" title="Edit" onclick="openEdit(${s.id})">✏️</button>
          <button class="btn-icon delete" title="Delete" onclick="deleteSighting(${s.id})">🗑</button>
        </div>
      </div>`;
  }).join('');
}

function updateStats(list) {
  document.getElementById('statTotal').textContent = list.length;
  document.getElementById('statSpecies').textContent = new Set(list.map(s => s.species_id)).size;
  document.getElementById('statObservers').textContent = new Set(list.map(s => s.observer)).size;
}

// ── Filters ────────────────────────────────────────────────────────────────

document.getElementById('filterObserver').addEventListener('input', debounce(loadSightings, 400));
document.getElementById('filterSpecies').addEventListener('change', loadSightings);
document.getElementById('clearFilters').addEventListener('click', () => {
  document.getElementById('filterObserver').value = '';
  document.getElementById('filterSpecies').value = '';
  loadSightings();
});

// ── Modal ──────────────────────────────────────────────────────────────────

const overlay = document.getElementById('modalOverlay');
const form = document.getElementById('sightingForm');

document.getElementById('openAddModal').addEventListener('click', () => openModal());
document.getElementById('closeModal').addEventListener('click', closeModal);
overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });

function openModal(sighting = null) {
  document.getElementById('modalTitle').textContent = sighting ? 'Edit Sighting' : 'Log a Sighting';
  document.getElementById('sightingId').value = sighting?.id ?? '';
  document.getElementById('formSpecies').value = sighting?.species_id ?? '';
  document.getElementById('formObserver').value = sighting?.observer ?? '';
  document.getElementById('formLocation').value = sighting?.location ?? '';
  document.getElementById('formLat').value = sighting?.latitude ?? '';
  document.getElementById('formLng').value = sighting?.longitude ?? '';
  document.getElementById('formCount').value = sighting?.count ?? 1;
  document.getElementById('formNotes').value = sighting?.notes ?? '';
  document.getElementById('formDate').value = sighting
    ? sighting.sighted_at.slice(0, 16)
    : new Date().toISOString().slice(0, 16);
  overlay.classList.remove('hidden');
}

function closeModal() { overlay.classList.add('hidden'); form.reset(); }

function openEdit(id) {
  const s = sightings.find(x => x.id === id);
  if (s) openModal(s);
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const id = document.getElementById('sightingId').value;
  const body = {
    species_id: Number(document.getElementById('formSpecies').value),
    observer: document.getElementById('formObserver').value.trim(),
    location: document.getElementById('formLocation').value.trim(),
    latitude: document.getElementById('formLat').value ? Number(document.getElementById('formLat').value) : null,
    longitude: document.getElementById('formLng').value ? Number(document.getElementById('formLng').value) : null,
    count: Number(document.getElementById('formCount').value),
    notes: document.getElementById('formNotes').value.trim() || null,
    sighted_at: document.getElementById('formDate').value + ':00',
  };

  try {
    if (id) {
      await fetchJSON(`/api/sightings/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    } else {
      await fetchJSON('/api/sightings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    }
    closeModal();
    await loadSightings();
  } catch (err) {
    alert('Error saving sighting: ' + err.message);
  }
});

async function deleteSighting(id) {
  if (!confirm('Delete this sighting? This cannot be undone.')) return;
  try {
    await fetchJSON(`/api/sightings/${id}`, { method: 'DELETE' });
    await loadSightings();
  } catch (err) {
    alert('Error deleting sighting: ' + err.message);
  }
}

// ── Utility ────────────────────────────────────────────────────────────────

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

init();
