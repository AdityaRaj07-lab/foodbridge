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

Every design and algorithmic choice is mapped to the verified research literature (R1–R15). Where papers do not provide empirical values, choices are documented as **Engineering Decisions** or **Configurable Assumptions**:

| Ref | Citation | Allowed Research Claim | Implementation in FoodBridge |
|---|---|---|---|
| **R1** | Shi et al., AAAI 2020 | Manual dispatch at rescue org; volunteer uncertainty; tiered notifications; automation unhelpful without workflow change | Human-in-the-loop matching: system suggests, counterparts confirm; tiered notifications |
| **R2** | Davis et al., Socio-Econ. Plan. Sci. 2014 | Food-bank scheduling with food-safety (spoilage/time), capacity and fleet constraints | Hard feasibility filters on travel time and pickup deadlines |
| **R3** | Dubey & Tanksale, Expert Syst. Appl. 2023 | Multi-depot VRP with time windows and split pickup/delivery (benchmark-tested) | Distance ranking; complex VRP solver omitted (Insufficient evidence for MVP) |
| **R4** | Nair et al., Socio-Econ. Plan. Sci. 2018 | Scheduling and routing with tabu search (Sydney) | Coordinates and windows stored; solver omitted (Insufficient evidence for MVP) |
| **R5** | Alhindi et al., IJACSA 2020 | VRP minimising route distance for a non-profit | Routing solver omitted (Insufficient evidence for MVP scale) |
| **R6** | Tanksale et al., Int. J. Prod. Econ. 2024 | Foodbank network design (Delhi case, partly estimated data) | Capacity utilization tracking; facility planning omitted (Insufficient evidence for MVP) |
| **R7** | Lowrey & Boyer, J. Bus. Logist. 2024 | One store matched to several pantries to address capacity limits | Greedy split allocation across ranked eligible recipients (`matchingPure.js`) |
| **R8** | Makhunga et al., J. Food Saf. Hyg. 2018 | Donor barriers (storage, cold transport, communication); safety-compliance data scarce | Mandatory safety declaration, storage conditions, and recipient inspection right |
| **R9** | Hecht & Neff, Sustainability 2019 | Evaluations observational; weight recovered most common metric; standard evaluation needed | Honest metrics separating listed, collected, and delivered per unit |
| **R10**| Spang et al., Annu. Rev. Environ. Resour. 2019 | Definitions and metrics inconsistent; robust evaluation needed | Strict per-unit reporting; zero cross-unit conversions; no fabricated carbon claims |
| **R11**| Oroski & da Silva, Waste Manag. Res. 2023 | Platform barriers: trust, behaviour change, heterogeneous actors; few empirical studies | Manual admin verification of organisation credentials; participant feedback ratings |
| **R12**| Ciulli et al., J. Bus. Ethics 2020 | Platform roles: informing, mobilising, measuring and reporting | In-app notification center, collector assignment, transparent operational metrics |
| **R13**| Harvey et al., Ind. Marketing Manag. 2020 | Members typically act as donors or recipients | Strict role-based access control (`DONOR`, `RECIPIENT`, `ADMIN`) |
| **R14**| Nica-Avram et al., J. Bus. Res. 2021 | ML on food-sharing data for food insecurity (privacy implications) | Approximate locations (~1 km) before acceptance; ML omitted from MVP |
| **R15**| FSSAI Save Food, Share Food pages & 2019 regulations | Indian context; registration and safety training; planned portal/app | Optional FSSAI licence field for donors; registration number for recipients |

> [!NOTE]
> **Engineering Decisions & Configurable Assumptions:**
> - **Row locking (`FOR UPDATE`), holds, and transactions:** Engineering decision for data concurrency; cite no paper for them.
> - **Five-factor score weights (0.35, 0.25, 0.20, 0.10, 0.10), 25 km/h urban speed, 30 min buffer, 30 min hold:** Configurable assumptions to be calibrated against municipal data, not empirical findings of R1 or any paper.
> - **Two-sided handover & never counting listed food as recovered:** Grounded in R1, R11 (human confirmation, trust) and R9, R10 (metrics and definitions).

---

## 8. Food Safety & Privacy Principles

- **No Safety Certification:** FoodBridge does not certify food safety or quality. Donors submit a mandatory hygiene declaration; recipients have the right and obligation to inspect food upon physical handover.
- **Privacy by Default:** Public listings and unaccepted offers display approximate locations only (~1 km radius). Exact street addresses and coordinator contact numbers are unlocked strictly after mutual request acceptance.

---

## 9. Known Limitations & Research Scope

- **No Vehicle Routing Solvers (VRP):** Excluded from the MVP due to lack of municipal scale justification in peer-reviewed literature. Coordinates and windows are captured for future extension.
- **Configurable Assumptions:** Urban speed assumptions (25 km/h) and handling buffers (30 min) are configuration defaults to be calibrated with local municipal transport data.
