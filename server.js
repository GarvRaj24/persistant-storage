/**
 * Task 02 - Persistent Storage with Database Integration
 * Uses LowDB (JSON file-based database) with ORM-like patterns
 * Demonstrates: database migrations, connection config, env variables
 */

require('dotenv').config();
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(express.json());

// ─── Database Setup (ORM-like with LowDB) ─────────────────────────
const dbDir = path.join(__dirname, 'data');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const adapter = new FileSync(path.join(dbDir, 'database.json'));
const db = low(adapter);

// Database Migration - set up schema/defaults
function runMigrations() {
  db.defaults({
    users: [],
    _meta: {
      version: '1.0.0',
      migrated_at: new Date().toISOString(),
      description: 'Users table with id, name, email, age fields',
    },
  }).write();
  console.log('✓ Database migrations applied');
  console.log(`✓ Database file: ${path.join(dbDir, 'database.json')}`);
}

runMigrations();

// ─── ORM-like Model ─────────────────────────────────────────────────
const UserModel = {
  findAll: () => db.get('users').value(),

  findById: (id) => db.get('users').find({ id }).value(),

  findByEmail: (email) =>
    db.get('users').find((u) => u.email.toLowerCase() === email.toLowerCase()).value(),

  create: (data) => {
    const user = {
      id: uuidv4(),
      name: data.name.trim(),
      email: data.email.toLowerCase().trim(),
      age: data.age,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.get('users').push(user).write();
    return user;
  },

  update: (id, data) => {
    const updates = { ...data, updatedAt: new Date().toISOString() };
    db.get('users').find({ id }).assign(updates).write();
    return db.get('users').find({ id }).value();
  },

  delete: (id) => {
    db.get('users').remove({ id }).write();
    return true;
  },
};

// ─── Validation ─────────────────────────────────────────────────────
function validateUser(data, requireAll = true) {
  const errors = [];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (requireAll || data.name !== undefined) {
    if (!data.name || data.name.trim() === '')
      errors.push('name is required');
  }
  if (requireAll || data.email !== undefined) {
    if (!data.email || !emailRegex.test(data.email))
      errors.push('email must be valid');
  }
  if (requireAll || data.age !== undefined) {
    if (data.age === undefined || !Number.isInteger(data.age) || data.age < 0)
      errors.push('age must be a positive integer');
  }
  return errors;
}

// ─── Routes ─────────────────────────────────────────────────────────

app.get('/users', (req, res) => {
  const users = UserModel.findAll();
  res.json({ success: true, count: users.length, data: users });
});

app.get('/users/:id', (req, res) => {
  const user = UserModel.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, data: user });
});

app.post('/users', (req, res) => {
  const errors = validateUser(req.body);
  if (errors.length) return res.status(400).json({ success: false, errors });

  if (UserModel.findByEmail(req.body.email)) {
    return res.status(400).json({ success: false, message: 'Email already in use' });
  }

  const user = UserModel.create(req.body);
  res.status(201).json({ success: true, data: user });
});

app.put('/users/:id', (req, res) => {
  const existing = UserModel.findById(req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'User not found' });

  const errors = validateUser(req.body, false);
  if (errors.length) return res.status(400).json({ success: false, errors });

  if (req.body.email) {
    const emailOwner = UserModel.findByEmail(req.body.email);
    if (emailOwner && emailOwner.id !== req.params.id) {
      return res.status(400).json({ success: false, message: 'Email already in use' });
    }
  }

  const updated = UserModel.update(req.params.id, {
    name: req.body.name || existing.name,
    email: req.body.email ? req.body.email.toLowerCase().trim() : existing.email,
    age: req.body.age !== undefined ? req.body.age : existing.age,
  });

  res.json({ success: true, data: updated });
});

app.delete('/users/:id', (req, res) => {
  if (!UserModel.findById(req.params.id)) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  UserModel.delete(req.params.id);
  res.json({ success: true, message: 'User deleted successfully' });
});

app.get('/db/status', (req, res) => {
  const meta = db.get('_meta').value();
  const userCount = db.get('users').size().value();
  res.json({ success: true, database: { ...meta, total_users: userCount } });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`Task 02 - Database Integration running on port ${PORT}`);
});

module.exports = app;
