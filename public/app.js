let userName = localStorage.getItem('movieclub_name') || '';

// --- Elements ---
const nameGate = document.getElementById('name-gate');
const appEl = document.getElementById('app');
const nameInput = document.getElementById('name-input');
const nameSubmit = document.getElementById('name-submit');
const currentUser = document.getElementById('current-user');
const changeName = document.getElementById('change-name');
const mastheadDate = document.getElementById('masthead-date');
const mastheadStats = document.getElementById('masthead-stats');

// --- Init ---

function enterApp() {
  nameGate.classList.add('hidden');
  appEl.classList.remove('hidden');
  currentUser.textContent = userName;

  const now = new Date();
  mastheadDate.textContent = now.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });

  loadEvents();
  loadMovies();
}

if (userName) enterApp();

nameSubmit.addEventListener('click', submitName);
nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitName(); });

function submitName() {
  const val = nameInput.value.trim();
  if (!val) return;
  userName = val;
  localStorage.setItem('movieclub_name', val);
  enterApp();
}

changeName.addEventListener('click', () => {
  localStorage.removeItem('movieclub_name');
  userName = '';
  nameInput.value = '';
  appEl.classList.add('hidden');
  nameGate.classList.remove('hidden');
  nameInput.focus();
});

// --- Tabs ---
document.querySelectorAll('.nav-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(tc => tc.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab + '-tab').classList.add('active');
  });
});

// --- Events ---
const newEventBtn = document.getElementById('new-event-btn');
const newEventForm = document.getElementById('new-event-form');
const eventsList = document.getElementById('events-list');
const noEvents = document.getElementById('no-events');

newEventBtn.addEventListener('click', () => {
  newEventForm.classList.toggle('hidden');
  if (!newEventForm.classList.contains('hidden')) {
    document.getElementById('event-title').focus();
  }
});

document.getElementById('event-cancel').addEventListener('click', () => {
  newEventForm.classList.add('hidden');
});

document.getElementById('event-save').addEventListener('click', async () => {
  const title = document.getElementById('event-title').value.trim();
  const date = document.getElementById('event-date').value;
  const time = document.getElementById('event-time').value;
  const location = document.getElementById('event-location').value.trim();
  const description = document.getElementById('event-description').value.trim();

  if (!title || !date || !time) return alert('Title, date, and time are required.');

  await fetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, date, time, location, description, created_by: userName })
  });

  document.getElementById('event-title').value = '';
  document.getElementById('event-date').value = '';
  document.getElementById('event-time').value = '19:00';
  document.getElementById('event-location').value = '';
  document.getElementById('event-description').value = '';
  newEventForm.classList.add('hidden');
  loadEvents();
});

async function loadEvents() {
  const res = await fetch('/api/events');
  const events = await res.json();

  updateStats(events.length, null);

  if (events.length === 0) {
    eventsList.innerHTML = '';
    noEvents.classList.remove('hidden');
    return;
  }

  noEvents.classList.add('hidden');
  const today = new Date().toISOString().split('T')[0];

  eventsList.innerHTML = events.map(ev => {
    const isPast = ev.date < today;
    const myRsvp = ev.rsvps.find(r => r.name === userName);
    const myStatus = myRsvp ? myRsvp.status : null;

    const yesNames = ev.rsvps.filter(r => r.status === 'yes').map(r => r.name);
    const maybeNames = ev.rsvps.filter(r => r.status === 'maybe').map(r => r.name);
    const noNames = ev.rsvps.filter(r => r.status === 'no').map(r => r.name);

    const dateObj = new Date(ev.date + 'T' + ev.time);
    const dateStr = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const timeStr = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

    const tallyParts = [];
    if (yesNames.length) tallyParts.push(`<span class="yes">Going: ${yesNames.join(', ')}</span>`);
    if (maybeNames.length) tallyParts.push(`<span class="maybe">Maybe: ${maybeNames.join(', ')}</span>`);
    if (noNames.length) tallyParts.push(`<span>Out: ${noNames.join(', ')}</span>`);

    return `
      <div class="event-card${isPast ? ' past' : ''}">
        <div class="event-kicker">${dateStr} &middot; ${timeStr}</div>
        <div class="event-headline">${esc(ev.title)}</div>
        <div class="event-meta">
          ${ev.location ? `${esc(ev.location)} · ` : ''}Posted by ${esc(ev.created_by)}
        </div>
        ${ev.description ? `<div class="event-desc">${esc(ev.description)}</div>` : ''}
        <div class="rsvp-row">
          <button class="rsvp-btn${myStatus === 'yes' ? ' active-yes' : ''}" onclick="rsvp(${ev.id}, 'yes')">
            Going${yesNames.length ? ` (${yesNames.length})` : ''}
          </button>
          <button class="rsvp-btn${myStatus === 'maybe' ? ' active-maybe' : ''}" onclick="rsvp(${ev.id}, 'maybe')">
            Maybe${maybeNames.length ? ` (${maybeNames.length})` : ''}
          </button>
          <button class="rsvp-btn${myStatus === 'no' ? ' active-no' : ''}" onclick="rsvp(${ev.id}, 'no')">
            Can't Make It${noNames.length ? ` (${noNames.length})` : ''}
          </button>
          <button class="event-delete" onclick="deleteEvent(${ev.id})" title="Delete">delete</button>
        </div>
        ${tallyParts.length ? `<div class="rsvp-tally">${tallyParts.join(' &middot; ')}</div>` : ''}
      </div>
    `;
  }).join('');
}

async function rsvp(eventId, status) {
  await fetch(`/api/events/${eventId}/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: userName, status })
  });
  loadEvents();
}

async function deleteEvent(id) {
  if (!confirm('Delete this event?')) return;
  await fetch(`/api/events/${id}`, { method: 'DELETE' });
  loadEvents();
}

// --- Movies ---
const newMovieBtn = document.getElementById('new-movie-btn');
const newMovieForm = document.getElementById('new-movie-form');
const moviesList = document.getElementById('movies-list');
const noMovies = document.getElementById('no-movies');

newMovieBtn.addEventListener('click', () => {
  newMovieForm.classList.toggle('hidden');
  if (!newMovieForm.classList.contains('hidden')) {
    document.getElementById('movie-title').focus();
  }
});

document.getElementById('movie-cancel').addEventListener('click', () => {
  newMovieForm.classList.add('hidden');
});

document.getElementById('movie-save').addEventListener('click', async () => {
  const title = document.getElementById('movie-title').value.trim();
  const year = document.getElementById('movie-year').value.trim();
  const note = document.getElementById('movie-note').value.trim();

  if (!title) return alert('Film title is required.');

  await fetch('/api/movies', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, year, suggested_by: userName, note })
  });

  document.getElementById('movie-title').value = '';
  document.getElementById('movie-year').value = '';
  document.getElementById('movie-note').value = '';
  newMovieForm.classList.add('hidden');
  loadMovies();
});

async function loadMovies() {
  const res = await fetch('/api/movies');
  const movies = await res.json();

  updateStats(null, movies.length);

  if (movies.length === 0) {
    moviesList.innerHTML = '';
    noMovies.classList.remove('hidden');
    return;
  }

  noMovies.classList.add('hidden');

  moviesList.innerHTML = '<div class="movies-grid">' + movies.map(m => {
    const voted = m.voters.includes(userName);

    return `
      <div class="movie-card">
        <div class="movie-top">
          <div class="vote-box${voted ? ' voted' : ''}" onclick="vote(${m.id})">
            <span class="vote-count">${m.vote_count}</span>
            <span class="vote-label">vote${m.vote_count !== 1 ? 's' : ''}</span>
          </div>
          <div class="movie-info">
            <div class="movie-byline">${esc(m.suggested_by)}</div>
            <div class="movie-headline">
              ${esc(m.title)}${m.year ? ` <span class="movie-year">(${esc(m.year)})</span>` : ''}
              <button class="movie-delete" onclick="deleteMovie(${m.id})" title="Delete">delete</button>
            </div>
            ${m.note ? `<div class="movie-note">"${esc(m.note)}"</div>` : ''}
            ${m.voters.length ? `<div class="movie-voters">Votes from: ${m.voters.join(', ')}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('') + '</div>';
}

async function vote(movieId) {
  await fetch(`/api/movies/${movieId}/vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: userName })
  });
  loadMovies();
}

async function deleteMovie(id) {
  if (!confirm('Remove this film?')) return;
  await fetch(`/api/movies/${id}`, { method: 'DELETE' });
  loadMovies();
}

// --- Stats ---
let cachedEvents = 0, cachedMovies = 0;

function updateStats(events, movies) {
  if (events !== null) cachedEvents = events;
  if (movies !== null) cachedMovies = movies;
  mastheadStats.textContent = `${cachedEvents} event${cachedEvents !== 1 ? 's' : ''} · ${cachedMovies} film${cachedMovies !== 1 ? 's' : ''}`;
}

// --- Util ---
function esc(str) {
  const el = document.createElement('span');
  el.textContent = str;
  return el.innerHTML;
}
