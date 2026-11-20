# FoodBridge: Architecture & Technical Decisions (ADR)

## 1. Matching Engine: Rule-Based Scoring vs. Machine Learning
- **Decision:** Use an explainable, deterministic rule-based matching engine with hard feasibility filters and a weighted score.
- **Justification:** Shi et al. 2020 [R1] demonstrated that ML claim-prediction required thousands of historical rescues (4,574) and noted that automating matching without workflow changes provides little benefit. An explainable formula builds trust [R11] and enables transparent breakdown of recommendations.
- **Status:** Adopted for MVP. ML deferred to future research phases.

## 2. Multi-Recipient Split Allocation
- **Decision:** Implement greedy multi-recipient split allocation for large listings.
- **Justification:** Lowrey & Boyer 2024 [R7] showed that matching one donor store to multiple pantries prevents overwhelming single-recipient capacity limits.
- **Status:** Adopted for MVP.

## 3. Concurrency & Over-Allocation Prevention (Engineering Decision)
- **Decision:** Use PostgreSQL database transactions (`prisma.$transaction`) with row-level locks (`SELECT ... FOR UPDATE` via raw SQL) and temporary holds (default 30 min expiry).
- **Justification:** In high-demand scenarios, multiple recipients may claim the same surplus listing simultaneously. Row-level locking guarantees atomic verification of remaining quantity and daily recipient capacity.
- **Evidence Status:** **Engineering decision, not a research finding.** Cite no research paper for database row locking.
- **Status:** Adopted for MVP.

## 4. Distance Calculation: Haversine vs. PostGIS
- **Decision:** Use application-level Haversine distance calculations with bounding-box pre-filtering in SQL queries.
- **Justification:** For a single city (Jaipur) at MVP scale (< 100 concurrent active listings), bounding-box SQL filtering followed by Haversine calculations performs within single-digit milliseconds and eliminates the heavy operational dependency on PostGIS.
- **Status:** Adopted for MVP.

## 5. Vehicle Routing Optimization (VRP): Deliberately Excluded
- **Decision:** Exclude multi-depot, time-windowed VRP solvers from the MVP.
- **Justification:** Studies proposing VRP heuristics [R3, R4, R5] were evaluated on benchmark instances or single-case simulations. At local municipal MVP scale, route solver complexity introduces unneeded latency and fragility. Geographic coordinates and time windows are captured to enable future routing optimization.
- **Evidence Status:** **Insufficient evidence for MVP scale.**
- **Status:** Excluded from MVP; planned for future phase.

## 6. Two-Sided Handover Confirmation
- **Decision:** Require both donor collection confirmation and recipient delivery confirmation (with inspected quantity received) before any food is marked as recovered.
- **Justification:** Spang et al. 2019 [R10] and Hecht & Neff 2019 [R9] emphasize that listed food must not be counted as recovered food. Two-sided confirmation guarantees data integrity and builds counterparty trust [R1, R11].
- **Status:** Adopted for MVP.

## 7. Storage and Units Policy
- **Decision:** Units are strictly tracked as `PORTIONS`, `KG`, `LITRES`, or `PACKETS`. Cross-unit conversions and cross-unit summations are forbidden.
- **Justification:** Different food types (e.g., litres of milk vs. portions of curry vs. packets of bread) cannot be reliably converted without detailed caloric/density data. Supported by Spang et al. 2019 [R10] and Hecht & Neff 2019 [R9].
- **Status:** Adopted for MVP.

## 8. Technology Stack Choices
- **Frontend:** React 18, Vite, Tailwind CSS, Leaflet + React-Leaflet (OpenStreetMap), Axios.
- **Backend:** Node.js, Express.js, Zod, Prisma ORM, PostgreSQL.
- **Testing:** Vitest, Supertest, React Testing Library.
- **Justification:** High developer productivity, type-safe schema validation, fast test execution, zero proprietary vendor lock-in, and full compatibility with standard container and serverless hosting environments.

## 9. Configurable Operational Assumptions vs. Research Findings
The following operational parameters are **configurable assumptions** rather than empirical findings of any research paper:
- **Five-factor score weights:** Distance (0.35), Time to Deadline (0.25), Capacity Need (0.20), Category Preference (0.10), Donor Preference (0.10). R1 supports only the general concept of human-in-the-loop ranking.
- **Urban travel speed:** Default 25 km/h for urban Jaipur transit.
- **Handling buffer:** Default 30 minutes for packaging, loading, and inspection at handover.
- **Hold duration:** Default 30 minutes for request acceptance reservation.
- **Tiered notification widening:** Default 30-minute interval before widening recipient notification radius.

## 10. Honest Impact Analytics Definitions
The following definitions are enforced across the FoodBridge analytics module and user interfaces:
- **Listed:** Total `quantityTotal` of listings that reached `AVAILABLE`, including later cancelled or expired ones.
- **Collected:** Quantity of requests that reached `COLLECTED` or `DELIVERED`.
- **Delivered:** Sum of `quantityReceived` for requests in `DELIVERED`. Only this counts as a successful handover.
- **Completion rate:** `DELIVERED` requests ÷ requests that reached `ACCEPTED`.
- **Listing-to-delivery conversion (per unit):** Delivered quantity ÷ listed quantity for that unit.
- **Average turnaround times:**
  - Listing published → first `ACCEPTED` timestamp (from `StatusHistory`).
  - `ACCEPTED` → `DELIVERED` timestamp (from `StatusHistory` and `CollectionRecord`).
- **Participation:**
  - Distinct donor organisations with at least one published listing.
  - Distinct recipient organisations with at least one delivered request.
- **Exception tracking:** Explicit distinct counts of `FAILED`, `CANCELLED`, and `EXPIRED` listings and requests.
- **Zero fictitious metrics:** No estimated food-waste prevention, no meals-saved multiplier, and no carbon offset (CO2e) figures. Measured values only.
