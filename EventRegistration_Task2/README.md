# Event Registration System — Backend API

A REST API for managing events and user registrations, built with **Express.js**, **Sequelize**, and **PostgreSQL**. Includes JWT authentication with two roles — `attendee` and `organizer` (plus `admin`) — so organizers can manage their own events while attendees browse events and manage their registrations.

## Features

- Auth: register / login with JWT, password hashing (bcrypt)
- Roles: `attendee`, `organizer`, `admin`
- Events: list (paginated, searchable, filterable), view details, create/update/delete (organizer/admin only, scoped to their own events)
- Registrations: register for an event, view your own registrations, cancel a registration
- Organizers can view the registration list for their own events
- Capacity enforcement (prevents overbooking) and duplicate-registration prevention
- Input validation via `express-validator`
- Centralized error handling

## Tech Stack

- Node.js + Express.js
- PostgreSQL + Sequelize ORM
- JWT (`jsonwebtoken`) + `bcryptjs`
- `express-validator`, `helmet`, `cors`, `morgan`

## Project Structure

```
src/
  config/db.js              Sequelize/PostgreSQL connection
  models/                   User, Event, Registration + associations
  controllers/               Business logic
  routes/                    Express routers
  middleware/auth.js         JWT verification + role-based authorization
  middleware/errorHandler.js 404 + centralized error handling
  utils/generateToken.js     JWT signing helper
  utils/syncDb.js            Standalone table sync script
  utils/seed.js              Sample data seeder
  app.js                     Express app (middleware + routes)
  server.js                  Entrypoint — connects DB, syncs, starts server
```

## Setup

### 1. Prerequisites
- Node.js 18+
- A running PostgreSQL instance, with a database created, e.g.:
  ```sql
  CREATE DATABASE event_registration;
  ```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `PORT` | Port the API listens on (default `5000`) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | PostgreSQL connection details |
| `JWT_SECRET` | Long random string used to sign JWTs |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |

### 4. Run
```bash
# Creates tables automatically on boot, then starts the server
npm run dev     # with nodemon (auto-restart)
# or
npm start
```

Optional: seed sample data (an organizer, an attendee, one event, one registration — **this drops and recreates all tables**):
```bash
npm run db:seed
```

Health check: `GET /health`

## API Reference

All request/response bodies are JSON. Protected routes require `Authorization: Bearer <token>`.

### Auth

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Body: `name, email, password, role?` (`attendee`\|`organizer`, defaults to `attendee`) |
| POST | `/api/auth/login` | Public | Body: `email, password` → returns user + `token` |
| GET | `/api/auth/me` | Private | Returns the logged-in user's profile |

### Events

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/events` | Public | List events. Query params: `page`, `limit`, `search`, `upcoming=true` |
| GET | `/api/events/:id` | Public | Event details, including `confirmedRegistrations` and `spotsRemaining` |
| POST | `/api/events` | organizer/admin | Create event. Body: `title, description?, location?, startsAt, endsAt?, capacity?, status?` |
| PUT | `/api/events/:id` | organizer (own)/admin | Update an event |
| DELETE | `/api/events/:id` | organizer (own)/admin | Delete an event (and its registrations) |

### Registrations

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/events/:eventId/register` | Private | Register the logged-in user for an event |
| GET | `/api/events/:eventId/registrations` | organizer (own)/admin | List everyone registered for an event |
| GET | `/api/registrations/me` | Private | List the logged-in user's registrations (`?status=confirmed\|cancelled`) |
| DELETE | `/api/registrations/:id` | Private (own)/admin | Cancel a registration |

## Example Requests

**Register**
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"secret123","role":"organizer"}'
```

**Create an event** (use the `token` returned above)
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"title":"Design Workshop","startsAt":"2026-09-01T10:00:00Z","capacity":30}'
```

**Register an attendee for an event**
```bash
curl -X POST http://localhost:5000/api/events/<EVENT_ID>/register \
  -H "Authorization: Bearer <ATTENDEE_TOKEN>"
```

**Cancel a registration**
```bash
curl -X DELETE http://localhost:5000/api/registrations/<REGISTRATION_ID> \
  -H "Authorization: Bearer <ATTENDEE_TOKEN>"
```

## Notes on Production Readiness

- `sequelize.sync()` is convenient for development; use `sequelize-cli` migrations for production so schema changes are tracked and reversible.
- Add rate limiting (e.g. `express-rate-limit`) on `/api/auth` routes to slow brute-force attempts.
- Consider email verification and password-reset flows if this goes beyond a prototype.
- Add pagination limits and indices as your `events`/`registrations` tables grow (an index on `events.starts_at` and the existing unique index on `(user_id, event_id)` in `registrations` already help).
