// Simple Express API (demo) to accept leads and serve leads.json
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
const DB = path.join(__dirname, 'leads.json');
if (!fs.existsSync(DB)) fs.writeFileSync(DB, '[]');

function readDB() {
  try { return JSON.parse(fs.readFileSync(DB, 'utf8') || '[]'); }
  catch (e) { return []; }
}
function writeDB(d) { fs.writeFileSync(DB, JSON.stringify(d, null, 2)); }

// Very simple rate limiting by IP (demo)
const rate = {};
function allow(ip) {
  const now = Date.now();
  rate[ip] = rate[ip] || [];
  rate[ip] = rate[ip].filter(t => now - t < 60 * 1000);
  if (rate[ip].length > 20) return false;
  rate[ip].push(now);
  return true;
}

app.post('/api/submit', (req, res) => {
  const ip = req.ip || req.connection.remoteAddress;
  if (!allow(ip)) return res.status(429).json({ error: 'Too many requests' });
  const { name, phone, area, message, source, ts } = req.body || {};
  if (!name || !phone || !area) return res.status(400).json({ error: 'Missing fields' });
  const leads = readDB();
  const lead = { id: Date.now(), name, phone, area, message: message || '', source: source || '', ts: ts || new Date().toISOString() };
  leads.push(lead);
  writeDB(leads);
  return res.json({ ok: true, lead });
});

app.get('/api/leads', (req, res) => {
  res.json(readDB());
});

app.post('/api/clear', (req, res) => {
  writeDB([]);
  res.json({ ok: true });
});

// Serve static site (for demo)
app.use(express.static(path.join(__dirname, '..')));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('API listening on', port));
