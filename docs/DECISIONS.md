# FoodBridge: Architecture & Technical Decisions (ADR)

## 1. Matching Engine: Rule-Based Scoring vs. Machine Learning
- **Decision:** Use an explainable, deterministic rule-based matching engine with hard feasibility filters and a weighted score.
- **Justification:** Shi et al. 2020 [R1] demonstrated that ML claim-prediction required thousands of historical rescues (4,574) and noted that automating matching without workflow changes provides little benefit. An explainable formula builds trust [R11] and enables transparent breakdown of recommendations.
- **Status:** Adopted for MVP. ML deferred to future research phases.

## 2. Multi-Recipient Split Allocation
- **Decision:** Implement greedy multi-recipient split allocation for large listings.
- **Justification:** Lowrey & Boyer 2024 [R7] showed that matching one donor store to multiple pantries prevents overwhelming single-recipient capacity limits.
- **Status:** Adopted for MVP.

## 3. Concurrency & Over-Allocation Prevention
- **Decision:** Use PostgreSQL database transactions (`prisma.$transaction`) with row-level locks (`SELECT ... FOR UPDATE` via raw SQL) and temporary holds (default 30 min expiry).
- **Justification:** In high-demand scenarios, multiple recipients may claim the same surplus listing simultaneously. Row-level locking guarantees atomic verification of remaining quantity and daily recipient capacity.
- **Status:** Adopted for MVP.

## 4. Distance Calculation: Haversine vs. PostGIS
- **Decision:** Use application-level Haversine distance calculations with bounding-box pre-filtering in SQL queries.
- **Justification:** For a single city (Jaipur) at MVP scale (< 100 concurrent active listings), bounding-box SQL filtering followed by Haversine calculations performs within single-digit milliseconds and eliminates the heavy operational dependency on PostGIS.
- **Status:** Adopted for MVP.

## 5. Vehicle Routing Optimization (VRP): Deliberately Excluded
- **Decision:** Exclude multi-depot, time-windowed VRP solvers from the MVP.
- **Justification:** Studies proposing VRP heuristics [R3, R4, R5] were evaluated on benchmark instances or single-case simulations. At local municipal MVP scale, route solver complexity introduces unneeded latency and fragility. Geographic coordinates and time windows are captured to enable future routing optimization.
- **Status:** Excluded from MVP; planned for future phase.

## 6. Two-Sided Handover Confirmation
- **Decision:** Require both donor collection confirmation and recipient delivery confirmation (with inspected quantity received) before any food is marked as recovered.
- **Justification:** Spang et al. 2019 [R10] and Hecht & Neff 2019 [R9] emphasize that listed food must not be counted as recovered food. Two-sided confirmation guarantees data integrity.
- **Status:** Adopted for MVP.

## 7. Storage and Units Policy
- **Decision:** Units are strictly tracked as `PORTIONS`, `KG`, `LITRES`, or `PACKETS`. Cross-unit conversions and cross-unit summations are forbidden.
- **Justification:** Different food types (e.g., litres of milk vs. portions of curry vs. packets of bread) cannot be reliably converted without detailed caloric/density data.
- **Status:** Adopted for MVP.

## 8. Technology Stack Choices
- **Frontend:** React 18, Vite, Tailwind CSS, Leaflet + React-Leaflet (OpenStreetMap), Axios.
- **Backend:** Node.js, Express.js, Zod, Prisma ORM, PostgreSQL.
- **Testing:** Vitest, Supertest, React Testing Library.
- **Justification:** High developer productivity, type-safe schema validation, fast test execution, zero proprietary vendor lock-in, and full compatibility with standard container and serverless hosting environments.
