# FoodBridge: Local Surplus Food Recovery Platform

> **Honest Operational Status:** This repository is a functional research-to-implementation MVP built for local surplus-food recovery in Jaipur, Rajasthan, India. It is grounded in 15 peer-reviewed studies (R1–R15) and strictly handles food for **human consumption only**. It has not yet undergone live field testing with municipal agencies.

---

## 1. Overview & Problem Context

In Jaipur, restaurants, caterers, college messes, and hotels frequently produce edible surplus food, while community kitchens, shelters, and food banks struggle with supply inconsistency. Coordination breaks down due to lack of real-time discovery, perishability deadlines, mismatched capacity, counterparty distrust, and safety compliance concerns.

FoodBridge addresses this gap through:
- **Verified Participant Network:** Admin verification of organisation identity and optional FSSAI credentials.
- **Explainable Matching Engine:** Transparent rule-based suggestions balancing proximity, recipient capacity, and deadline feasibility. No unverified "black-box" machine learning.
- **Split Allocation:** Large surplus batches are automatically distributed across multiple eligible recipients up to their remaining daily capacity (Lowrey & Boyer 2024).
- **Two-Sided Handover Accountability:** Recovery is recorded only when both donor confirms collection and recipient confirms physical delivery after inspection.
- **Honest Metrics:** Strict per-unit reporting (Portions, Kg, Litres, Packets). No unit conversions; no fabricated carbon or hunger alleviation claims.

---

## 2. Technology Stack

- **Frontend:** React 18 (Vite), Tailwind CSS, React Router v6, Axios, Leaflet + React-Leaflet (OpenStreetMap tiles).
- **Backend:** Node.js, Express.js (ES Modules), Zod validation, JWT authentication (access token + httpOnly refresh cookie), Helmet, CORS, Express-Rate-Limit, node-cron.
- **Database:** PostgreSQL with Prisma ORM and custom SQL constraints/indexes.
- **Testing:** Vitest, Supertest, React Testing Library, scripted end-to-end verification (`npm run verify:flow`).

---

## 3. Project Structure

```
foodbridge/
  README.md
  docs/
    ARCHITECTURE.md     # High-level architecture, state machines, ER diagrams
    API.md              # REST API specification & error schemas
    DECISIONS.md        # Architecture Decision Records (ADRs)
    TRACEABILITY.md     # Research-to-feature matrix (R1-R15)
    DEPLOYMENT.md       # Cloud deployment instructions & free-tier notes
    postman/            # Postman collection
  server/
    prisma/             # Schema, migrations, and seed script
    src/
      app.js            # Express application setup
      server.js         # HTTP server entrypoint
      config/           # Environment validation & matching engine parameters
      middleware/       # Auth, RBAC, Zod validation, error handler, rate limit
      modules/          # Feature modules (auth, listings, matching, requests, etc.)
      jobs/             # node-cron background maintenance tasks
      utils/            # Geo, time, structured logger, custom errors
    tests/              # Unit and integration test suites
    scripts/            # verify-flow.js verification script
  client/
    src/
      api/              # Axios client with automatic token refresh
      components/       # Reusable UI, layout, map, and listing widgets
      pages/            # Application pages (Donor, Recipient, Admin, Browse, etc.)
      context/          # AuthContext and state providers
```

---

## 4. Getting Started & Local Setup

### Prerequisites
- Node.js >= 18 (Tested on Node.js v26.13.1)
- npm >= 9 (Tested on npm 11.20.0)
- PostgreSQL database (local or hosted on Neon/Supabase)

### Setup Steps
1. **Clone and Install Dependencies:**
   ```bash
   git clone <repository-url> foodbridge
   cd foodbridge
   npm install
   ```

2. **Configure Environment Variables:**
   ```bash
   cp .env.example .env
   cp server/.env.example server/.env
   # Edit server/.env to set your PostgreSQL connection string
   ```

3. **Database Migrations & Seed:**
   ```bash
   cd server
   npx prisma migrate dev
   node prisma/seed.js
   cd ..
   ```

4. **Run Development Servers:**
   ```bash
   # Run server (port 5000)
   npm run dev:server

   # In a separate terminal, run client (port 5173)
   npm run dev:client
   ```

5. **Run Automated Tests:**
   ```bash
   npm test
   ```

---

## 5. Food Safety & Privacy Principles

- **No Safety Certification:** FoodBridge does not certify food safety or quality. Donors submit a mandatory hygiene declaration; recipients have the right and obligation to inspect food upon physical handover.
- **Privacy by Default:** Public listings and unaccepted offers display approximate locations only (~1 km radius). Exact street addresses and coordinator contact numbers are unlocked strictly after mutual request acceptance.

---

## 6. Known Limitations & Research Scope

- **No Vehicle Routing Solvers (VRP):** Excluded from the MVP due to lack of municipal scale justification in peer-reviewed literature. Coordinates and windows are captured for future extension.
- **Configurable Assumptions:** Urban speed assumptions (25 km/h) and handling buffers (30 min) are configuration defaults to be calibrated with local municipal transport data.
