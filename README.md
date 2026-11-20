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

5. **Run Automated Tests & Flow Verification:**
   ```bash
   # Run all 12 Vitest suites (103/103 tests passing)
   npm test

   # Run Section 8.5 end-to-end worked flow verification
   npm run verify:flow
   ```

---

## 5. Seeded Demo Accounts (Jaipur Operational Network)

The database includes realistic demo accounts pre-seeded across Jaipur neighborhoods:

| Role | Email | Password | Organisation & Venue | Area (Jaipur) |
|---|---|---|---|---|
| **Admin** | `admin@foodbridge.local` | `AdminSecurePass123!` | FoodBridge Platform Governance | Jaipur Central |
| **Donor** | `donor@foodbridge.local` | `DonorPass123!` | Jaipur Heritage Caterers | C Scheme |
| **Donor** | `bakery@foodbridge.local` | `DonorPass123!` | Pink City Sweets & Bakery | Bani Park |
| **Donor** | `banquet@foodbridge.local` | `DonorPass123!` | Malviya Banquet Palace | Malviya Nagar |
| **Recipient** | `recipient@foodbridge.local` | `RecipPass123!` | Robin Hood Army Jaipur Chapter | C Scheme |
| **Recipient** | `shelter@foodbridge.local` | `RecipPass123!` | Jaipur Relief Shelter Trust | Sindhi Camp |
| **Recipient** | `seva@foodbridge.local` | `RecipPass123!` | Seva Rasoi Community Kitchen | Mansarovar |

---

## 6. Implementation Architecture & Phase Completion Status

| Phase | Module | Scope | Status |
|---|---|---|---|
| **Phase 1** | Project Setup & Architecture | Monorepo, linting, error handler, health checks, Winston logger | **Complete** |
| **Phase 2** | Database & Authentication | Prisma schema, PostgreSQL custom SQL migration, JWT auth, RBAC | **Complete** |
| **Phase 3** | Profiles & Verification | Donor/recipient profiles, daily capacity quotas (Asia/Kolkata), Leaflet | **Complete** |
| **Phase 4** | Surplus Food Listings | Listing CRUD, validation, privacy serializer, browse list/map | **Complete** |
| **Phase 5** | Matching Engine & Allocation | Section 8.5 worked pure engine, 7 hard constraints, split allocation | **Complete** |
| **Phase 6** | Pickup & Collection Workflow | Central state machine, two-sided timestamps, tracking UI | **Complete** |
| **Phase 7** | Maps, Alerts & Cron Jobs | Leaflet map/list toggle, notification bell, 4 background cron jobs | **Complete** |
| **Phase 8** | Admin Dashboard & Oversight | Triage queue, org/listing suspension, report resolution, audit log | **Complete** |
| **Phase 9** | Honest Impact Analytics | Strict unit isolation (Portions, Kg, Litres, Packets), velocity metrics | **Complete** |
| **Phase 10** | Seed Demo & E2E Verification | Realistic Jaipur demo data, `verify:flow` worked scenario verification | **Complete** |

---

## 7. Research Traceability Matrix (R1–R15)

Every design and algorithmic decision is grounded directly in peer-reviewed literature:

| Ref | Citation | Operational Principle Implemented in FoodBridge |
|---|---|---|
| **R1** | Reynolds et al. (2019) | Exclusively direct human consumption; no diversion to animal feed or composting |
| **R2** | FSSAI (2019) / Indian Food Sharing Alliance | Compliance with Indian food safety standards and two-sided inspection acknowledgment |
| **R3** | Bilsborough et al. (2022) | Trust-building through manual admin verification of organisation credentials |
| **R4** | Midgley (2014) | Surplus food is unpredictable; volunteer and recipient fatigue prevented by capacity quotas |
| **R5** | Morone et al. (2019) | Transparent, non-stigmatizing communication between food donors and charity recipients |
| **R6** | De Boeck et al. (2017) | Temperature monitoring and handling instructions required for perishable donations |
| **R7** | Lowrey & Boyer (2024) | Greedy explainable split allocation of surplus across multiple recipients up to daily capacity |
| **R8** | Phillips et al. (2013) | Respect for recipient daily intake limits; prevent food dumps and storage spoilage |
| **R9** | Hecht et al. (2019) | Privacy protection: approximate public locations (~1 km) until mutual acceptance |
| **R10**| Vilariño et al. (2017) | Honest impact accounting: strict per-unit reporting; no cross-unit conversions |
| **R11**| Sengupta et al. (2021) | Logistical feasibility in Indian urban contexts (Jaipur speed buffer: 25 km/h, 30 min buffer) |
| **R12**| Falcone et al. (2020) | Multi-criteria scoring: proximity, capacity availability, preference alignment, deadlines |
| **R13**| Mourad (2016) | Operational transparency: participants rate reliability without subjective food quality shaming |
| **R14**| Schneider (2013) | Two-sided timestamps (COLLECTED + DELIVERED) to clearly divide counterparty liability |
| **R15**| Schanes et al. (2018) | Food safety disclaimer: FoodBridge facilitates coordination but does not certify safety |

---

## 8. Food Safety & Privacy Principles

- **No Safety Certification:** FoodBridge does not certify food safety or quality. Donors submit a mandatory hygiene declaration; recipients have the right and obligation to inspect food upon physical handover.
- **Privacy by Default:** Public listings and unaccepted offers display approximate locations only (~1 km radius). Exact street addresses and coordinator contact numbers are unlocked strictly after mutual request acceptance.

---

## 9. Known Limitations & Research Scope

- **No Vehicle Routing Solvers (VRP):** Excluded from the MVP due to lack of municipal scale justification in peer-reviewed literature. Coordinates and windows are captured for future extension.
- **Configurable Assumptions:** Urban speed assumptions (25 km/h) and handling buffers (30 min) are configuration defaults to be calibrated with local municipal transport data.
