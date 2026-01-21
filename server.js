const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Simple in-memory storage for alerts (use a DB like MongoDB for production)
let alerts = [];
let isLoggedIn = false; // Simple session flag (not secure; use sessions in production)

// Middleware
app.use(bodyParser.json());
app.use(express.static('public'));

// Login endpoint (hardcoded for demo; use bcrypt for real passwords)
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'owner' && password === 'password') { // Change this!
    isLoggedIn = true;
    res.json({ success: true });
  } else {
    res.json({ success: false });
  }
});

// Logout
app.post('/logout', (req, res) => {
  isLoggedIn = false;
  res.json({ success: true });
});

// Get alerts
app.get('/alerts', (req, res) => {
  res.json(alerts);
});

// Issue alert (only if logged in)
app.post('/issue-alert', (req, res) => {
  if (!isLoggedIn) return res.status(403).json({ error: 'Not logged in' });
  const { type, title, message, polygon } = req.body; // polygon is array of [lat, lng] points
  alerts.push({ id: Date.now(), type, title, message, polygon });
  res.json({ success: true });
});

// Delete alert
app.delete('/alert/:id', (req, res) => {
  if (!isLoggedIn) return res.status(403).json({ error: 'Not logged in' });
  alerts = alerts.filter(a => a.id != req.params.id);
  res.json({ success: true });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));