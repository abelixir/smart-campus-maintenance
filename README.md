# CampusCare: Priority-Aware Smart Campus Maintenance and Work Order Scheduling System

**Adama Science and Technology University**
Department of Computer Science and Engineering
Capstone Project – 5th Year, Section 1

## What it does

Students and staff report maintenance problems. Supervisors review them, set severity, safety risk and affected people, and get a **priority score** and a **technician recommendation** based on skill, availability and workload. Supervisors approve or override with a reason. Technicians update progress and attach a completion photo. Reporters track their complaints and get in-app notifications.

Priority score: `P = 0.35·Severity + 0.30·SafetyRisk + 0.20·AffectedPeople + 0.15·WaitingLevel` (each 1–5).
The recommendation is a greedy heuristic, not a globally optimal schedule, and it is compared with a First-Come-First-Served baseline.

## Tech stack

- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express 5
- Database: MongoDB (Mongoose)
- Auth: JWT + bcrypt, role-based access (reporter, technician, supervisor, admin)
- Images: Cloudinary
- Tests: Jest + Supertest

## Setup

Requirements: Node.js 20+, a MongoDB database, a free Cloudinary account.

### Backend

```bash
cd backend
npm install
cp .env.example .env      # then fill in the values
npm run seed              # creates the admin (set SEED_DEMO=true for demo users and data)
npm run dev               # http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env      # VITE_API_URL, only needed when the API is not on localhost:5000
npm run dev               # http://localhost:5173
```

### Demo accounts (when `SEED_DEMO=true`)

All use the `ADMIN_PASSWORD` from `backend/.env`.

| Role | Email |
|---|---|
| Admin | the `ADMIN_EMAIL` value |
| Supervisor | supervisor@campuscare.com |
| Reporter | reporter@campuscare.com |
| Technicians | dawit@campuscare.com, hana@campuscare.com, samuel@campuscare.com |

## Tests and evaluation

```bash
cd backend
npm test            # unit tests: priority score, scheduler, role checks, input validation
npm run simulate    # FCFS vs Priority-Aware on 50, 100, 200 synthetic requests (30 runs each)
```

`npm run simulate` writes `backend/evaluation-results.csv`. This is **synthetic data**, not real institutional records. It compares three methods: FCFS, FCFS with workload balancing, and Priority-Aware, so the effect of priority ordering can be separated from the effect of workload balancing.

## Main API routes

| Method | Route | Who |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public (rate limited) |
| POST | /api/complaints | reporter |
| GET | /api/complaints, /api/complaints/my, /api/complaints/:id | by role |
| GET | /api/complaints/recommendations | supervisor, admin |
| GET | /api/complaints/evaluation | supervisor, admin |
| PATCH | /api/complaints/:id/priority, /assign | supervisor, admin |
| PATCH | /api/complaints/:id/status | technician (own), supervisor, admin |
| POST | /api/complaints/:id/work | assigned technician |
| GET/PATCH | /api/notifications, /api/notifications/read-all | signed-in user |
| GET/POST/PATCH/DELETE | /api/admin/users, /api/admin/setup/... | admin |

## Project structure

```
backend/
  src/
    config/        database and Cloudinary
    controllers/   request handling
    middleware/    auth, validation, error handler
    models/        User, Complaint, Category, Location, Notification
    routes/        API routes
    utils/         priorityScore.js, scheduler.js, notify.js
    seed.js        admin and demo data
    simulate.js    evaluation experiments
  tests/           Jest tests
frontend/
  src/
    pages/         Dashboard, ComplaintDetails, Evaluation, Setup, ...
    components/    layout and UI parts
    context/       AuthContext
```

## Deployment notes

- Set `CLIENT_URL` on the backend to the frontend address, and `VITE_API_URL` on the frontend build to the backend address.
- Use a long random `JWT_SECRET` and a strong `ADMIN_PASSWORD`. Never commit `.env` files.
- Set `NODE_ENV=production` when hosting behind a proxy.

## Limitations

- Priority weights are initial design values and should be validated with maintenance staff.
- Estimated durations default to 60 minutes unless a supervisor sets them.
- Technician availability is a simple on/off value, not a shift calendar.
- Evaluation results come from synthetic data.