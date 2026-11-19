# FoodBridge: Research-to-Feature Traceability Matrix

This document tracks all features and technical decisions directly to the verified research literature (R1–R15).
Where literature does not provide empirical numbers, choices are explicitly marked as **configurable assumptions** rather than research findings.

## Evidence Base Summary

- **R1:** Shi et al., AAAI 2020 (412 Food Rescue) — Dispatch via proximity calls; volunteer claiming; tiered notifications (nearby first); ML prediction reached AUC 0.81 on 4,574 historical rescues; authors emphasized automation without workflow change is unhelpful.
- **R2:** Davis et al., SEPS 2014 — Food-bank scheduling with food-safety (holding/spoilage time), vehicle capacity, and frequency constraints.
- **R3:** Dubey & Tanksale, ESWA 2023 — Multi-depot VRP with time windows and split pickup/delivery (180 benchmark instances).
- **R4:** Nair et al., SEPS 2018 — Integrated scheduling and routing using tabu search (Sydney network).
- **R5:** Alhindi et al., IJACSA 2020 — VRP minimizing route distance for non-profit food recovery.
- **R6:** Tanksale et al., IJPE 2024 — Foodbank network design via MIP in Delhi (partly estimated data).
- **R7:** Lowrey & Boyer, JBL 2024 — Pantry Direct: one donor matched to multiple pantries to address capacity limits.
- **R8:** Makhunga et al., JFSH 2018 — Donor barriers: storage, cold transport, communication; compliance data scarce.
- **R9:** Hecht & Neff, Sustainability 2019 — 19 observational studies; recovered weight most common metric; need for standardized evaluation.
- **R10:** Spang et al., Annu. Rev. 2019 — Food loss/waste metrics inconsistent; robust evaluation framework needed.
- **R11:** Oroski & da Silva, WMR 2023 — Platform barriers: trust, behavior change, heterogeneous actors; lack of empirical studies.
- **R12:** Ciulli et al., JBE 2020 — Platform broker roles: informing, mobilizing transport/volunteers, measuring impact.
- **R13:** Harvey et al., IMM 2020 — Food sharing networks (OLIO): reciprocity rare; actors are typically distinct donors or recipients.
- **R14:** Nica-Avram et al., JBR 2021 — Machine learning on platform behavior to model food insecurity; privacy risks.
- **R15:** FSSAI Save Food Share Food guidelines & 2019 Regulations — Surplus-food agency registration and food hygiene protocols in India.

## Traceability Matrix

| # | Research finding | Identified problem | FoodBridge feature | Technical implementation | Priority | Evidence status |
|---|---|---|---|---|---|---|
| 1 | Matching at rescue org is manual; volunteer claiming uncertain; full automation unhelpful without workflow changes [R1] | Over-promising and silent failure | Human-in-the-loop matching: system suggests, both parties confirm | `Match` suggestions; `DonationRequest` requires counterpart acceptance | MVP | Fully supported |
| 2 | Operational tiered notification by proximity [R1] | Listings go unseen or expire before pickup | Tiered alerts: nearest eligible recipients notified first; widened after delay | In-app notifications; `widenNotifications` cron job | MVP | Supported (delay & radius are config assumptions) |
| 3 | Safety/spoilage and time limits act as constraints [R2] | Food spoils before consumption | Hard filters for pickup deadline feasibility and holding time | `travelMinutes + handlingBufferMin <= pickupDeadline`; optional `maxHoldingHours` | MVP | Supported (buffer and speeds are config assumptions) |
| 4 | Donor barriers: storage, cold chain, hygiene compliance data scarce [R8] | Unsafe food or lack of accountability at handover | Mandatory safety declaration, storage conditions, inspection right, issue reporting | Zod validation; `safetyDeclaredAt`; `IssueReport` with `UNSAFE_FOOD` | MVP | Fully supported |
| 5 | One retailer matched to multiple pantries to respect capacity [R7] | Single recipient cannot absorb large surplus batches | Greedy split allocation across ranked eligible recipients | Pure matching algorithm; transactional reservation preventing over-allocation | MVP | Fully supported |
| 6 | VRP with time windows, multi-depot, split delivery [R3, R4, R5] | Complex multi-stop routes with limited fleet | Vehicle routing optimization | Excluded from MVP (evidence is benchmark/single-case); coordinates and time windows stored | Future | Insufficient evidence for MVP scale |
| 7 | Routing algorithms tested on synthetic benchmarks [R3, R4, R5] | Unproven benefit for small urban Jaipur network | Distance-ranked suggestions only | Haversine distance, no external solver | MVP | Fully supported |
| 8 | Strategic food bank network design under capacity constraints [R6] | Planning requires empirical demand data | Continuous data collection of capacity and participation | `RecipientCapacity`, `StatusHistory`, analytics tables | Future | Insufficient data yet |
| 9 | Recovered weight most common metric; definitions inconsistent [R9, R10] | Listed food mistaken for actually recovered food | Honest impact dashboard separating listed, collected, and delivered per unit | Aggregated queries per unit; no cross-unit conversion; explicit definitions | MVP | Fully supported |
| 10 | Low trust and actor heterogeneity are key barriers [R11] | Low user adoption and counterparty distrust | Organisation verification by admin; transparent scoring; handover feedback | `VerificationRecord`, admin audit log, `Feedback` | MVP | Fully supported |
| 11 | Broker roles: inform, mobilize, measure [R12] | Platform mission creep | Real-time alerts, collector assignment, transparent metrics | In-app notifications; `PickupSchedule.collectorType` | MVP | Fully supported |
| 12 | Members act either as donors or recipients; reciprocity rare [R13] | Confusion from symmetric P2P roles | Strict role separation (`DONOR`, `RECIPIENT`, `ADMIN`) | RBAC middleware; dedicated donor and recipient dashboards | MVP | Fully supported |
| 13 | ML prediction on platform data requires large datasets [R1] & raises privacy risks [R14] | Lack of training data; profiling risks | No ML in MVP; clean event timestamps logged for future research | Event timestamps in `StatusHistory` and `CollectionRecord` | Future | Fully supported |
| 14 | Indian regulations require registration and hygiene training [R15] | Compliance and credibility expectations | Optional FSSAI licence field for donors; registration number for recipients | `Organisation.fssaiNumber`, `registrationNumber`; admin verification workflow | MVP | Contextual regulatory baseline |
| 15 | Local operational evidence is scarce [R9, R11] | Inability to evaluate platform performance | Built-in instrumentation for lifecycle timing and failure reasons | Detailed `StatusHistory` with transition timestamps and reasons | MVP | Fully supported |
