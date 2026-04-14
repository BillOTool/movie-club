const express = require('express');
const path = require('path');
const { read, write, nextId } = require('./db');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Events ---

app.get('/api/events', (req, res) => {
  const data = read();
  const events = data.events.sort((a, b) => {
    const da = a.date + a.time;
    const db = b.date + b.time;
    return da < db ? -1 : da > db ? 1 : 0;
  });
  res.json(events);
});

app.post('/api/events', (req, res) => {
  const { title, date, time, location, description, created_by } = req.body;
  if (!title || !date || !time || !created_by) {
    return res.status(400).json({ error: 'Title, date, time, and your name are required' });
  }
  const data = read();
  const event = {
    id: nextId(data),
    title, date, time,
    location: location || '',
    description: description || '',
    created_by,
    rsvps: [],
    created_at: new Date().toISOString()
  };
  data.events.push(event);
  write(data);
  res.json({ id: event.id });
});

app.delete('/api/events/:id', (req, res) => {
  const data = read();
  const id = Number(req.params.id);
  data.events = data.events.filter(e => e.id !== id);
  write(data);
  res.json({ ok: true });
});

app.post('/api/events/:id/rsvp', (req, res) => {
  const { name, status } = req.body;
  if (!name || !status) {
    return res.status(400).json({ error: 'Name and status are required' });
  }
  const data = read();
  const id = Number(req.params.id);
  const event = data.events.find(e => e.id === id);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const existing = event.rsvps.findIndex(r => r.name === name);
  if (existing >= 0) {
    event.rsvps[existing].status = status;
  } else {
    event.rsvps.push({ name, status });
  }
  write(data);
  res.json({ ok: true });
});

// --- Movies ---

app.get('/api/movies', (req, res) => {
  const data = read();
  const movies = data.movies
    .map(m => ({ ...m, vote_count: m.voters.length }))
    .sort((a, b) => b.vote_count - a.vote_count || b.id - a.id);
  res.json(movies);
});

app.post('/api/movies', (req, res) => {
  const { title, year, suggested_by, note } = req.body;
  if (!title || !suggested_by) {
    return res.status(400).json({ error: 'Title and your name are required' });
  }
  const data = read();
  const movie = {
    id: nextId(data),
    title,
    year: year || '',
    suggested_by,
    note: note || '',
    voters: [],
    created_at: new Date().toISOString()
  };
  data.movies.push(movie);
  write(data);
  res.json({ id: movie.id });
});

app.delete('/api/movies/:id', (req, res) => {
  const data = read();
  const id = Number(req.params.id);
  data.movies = data.movies.filter(m => m.id !== id);
  write(data);
  res.json({ ok: true });
});

app.post('/api/movies/:id/vote', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  const data = read();
  const id = Number(req.params.id);
  const movie = data.movies.find(m => m.id === id);
  if (!movie) return res.status(404).json({ error: 'Movie not found' });

  const idx = movie.voters.indexOf(name);
  if (idx >= 0) {
    movie.voters.splice(idx, 1);
    write(data);
    res.json({ voted: false });
  } else {
    movie.voters.push(name);
    write(data);
    res.json({ voted: true });
  }
});

const PORT = process.env.PORT || 3333;
app.listen(PORT, () => {
  console.log(`Movie Club running at http://localhost:${PORT}`);
});
