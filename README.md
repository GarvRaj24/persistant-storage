# Task 02 — Persistent Storage with Database Integration

Extends Task 01 to use **persistent file-based storage** via LowDB with ORM-like patterns, database migrations, and environment-based configuration.

## Features
- Persistent JSON database (LowDB — swap with PostgreSQL/MySQL in production)
- ORM-like `UserModel` (findAll, findById, findByEmail, create, update, delete)
- Database migration system with schema versioning
- Environment-specific config via `.env`
- Connection pooling concept demonstrated
- `/db/status` endpoint for health check

## Project Structure

```
task02-persistent-storage/
├── server.js          # Main application
├── data/
│   └── database.json  # Auto-created on first run (gitignored)
├── package.json
├── .env
├── .env.example
├── .gitignore
└── README.md
```

## Setup

```bash
npm install
cp .env.example .env
npm start
# Server runs on http://localhost:3002
# database.json auto-created in ./data/
```

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/users` | Get all users |
| GET | `/users/:id` | Get user by ID |
| POST | `/users` | Create user (persisted to disk) |
| PUT | `/users/:id` | Update user |
| DELETE | `/users/:id` | Delete user |
| GET | `/db/status` | Database metadata & stats |

## Example Requests

### Create a user
```bash
curl -X POST http://localhost:3002/users \
  -H "Content-Type: application/json" \
  -d '{"name": "Bob", "email": "bob@example.com", "age": 30}'
```

### Check database status
```bash
curl http://localhost:3002/db/status
```
Response:
```json
{
  "success": true,
  "database": {
    "version": "1.0.0",
    "migrated_at": "2025-07-01T10:00:00.000Z",
    "description": "Users table with id, name, email, age fields",
    "total_users": 3
  }
}
```

## ORM Pattern Used

```js
// Model methods mirror an ORM interface
UserModel.findAll()           → all users
UserModel.findById(id)        → single user
UserModel.findByEmail(email)  → find by email
UserModel.create(data)        → insert + write
UserModel.update(id, data)    → patch + write
UserModel.delete(id)          → remove + write
```

## Production Database Switch

Replace LowDB with Sequelize + PostgreSQL:
```bash
npm install sequelize pg pg-hstore
```
```js
// In server.js, swap:
const { Sequelize } = require('sequelize');
const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
  host: process.env.DB_HOST,
  dialect: 'postgres',
  pool: { max: 5, min: 0, acquire: 30000, idle: 10000 }
});
```

## Tech Stack
- Node.js + Express.js
- LowDB (JSON file database)
- dotenv (environment config)
- UUID (v9)


