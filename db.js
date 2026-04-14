const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data.json');

const DEFAULT = { events: [], movies: [], nextId: 1 };

function read() {
  if (!fs.existsSync(DB_PATH)) return { ...DEFAULT };
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function write(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function nextId(data) {
  const id = data.nextId || 1;
  data.nextId = id + 1;
  return id;
}

module.exports = { read, write, nextId };
