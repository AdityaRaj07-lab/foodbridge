# FoodBridge: Research-to-Feature Traceability Matrix

This document tracks all features, architectural choices, and technical decisions directly to the verified research literature (R1–R15).
Where the research literature does not provide empirical justification, choices are explicitly marked as **Engineering decision** or **Configurable assumption**.

---

## Authoritative Research Evidence Base (R1–R15)

| Ref | Citation | Core Research Finding & Allowed Claim |
|---|---|---|
| **R1** | Shi et al., AAAI 2020 | Manual dispatch at a rescue organisation; volunteer uncertainty; tiered notifications; authors say automating matching would not help without workflow change |
| **R2** | Davis et al., Socio-Econ. Plan. Sci. 2014 | Food-bank scheduling with food-safety (spoilage/time), capacity and fleet constraints |
| **R3** | Dubey & Tanksale, Expert Syst. Appl. 2023 | Multi-depot VRP with time windows and split pickup/delivery (benchmark-tested) |
| **R4** | Nair et al., Socio-Econ. Plan. Sci. 2018 | Scheduling and routing with tabu search (Sydney) |
| **R5** | Alhindi et al., IJACSA 2020 | VRP minimising route distance for a non-profit |
| **R6** | Tanksale et al., Int. J. Prod. Econ. 2024 | Foodbank network design (Delhi case, partly estimated data) |
| **R7** | Lowrey & Boyer, J. Bus. Logist. 2024 | One store matched to several pantries to address capacity limits |
| **R8** | Makhunga et al., J. Food Saf. Hyg. 2018 | Donor barriers (storage, cold transport, communication); safety-compliance data scarce |
| **R9** | Hecht & Neff, Sustainability 2019 | Evaluations observational; weight recovered most common metric; standard evaluation needed |
| **R10**| Spang et al., Annu. Rev. Environ. Resour. 2019 | Definitions and metrics inconsistent; robust evaluation needed |
| **R11**| Oroski & da Silva, Waste Manag. Res. 2023 | Platform barriers: trust, behaviour change, heterogeneous actors; few empirical studies |
| **R12**| Ciulli et al., J. Bus. Ethics 2020 | Platform roles: informing, mobilising, measuring and reporting |
| **R13**| Harvey et al., Ind. Marketing Manag. 2020 | Members typically act as donors or recipients |
| **R14**| Nica-Avram et al., J. Bus. Res. 2021 | ML on food-sharing data for food insecurity (privacy implications) |
| **R15**| FSSAI Save Food, Share Food pages and 2019 regulations | Indian context; registration and safety training; planned portal/app |

---

## Traceability Matrix

| # | Research finding | Problem | Feature | Implementation | Priority | Evidence / Decision status |
|---|---|---|---|---|---|---|
| 1 | Manual dispatch at rescue org; volunteer uncertainty; full automation unhelpful without workflow change [R1] | Over-promising and automated assignment failure | Human-in-the-loop matching: system suggests, both parties confirm | `Match` suggestions; `DonationRequest` requires counterpart acceptance | MVP | **Fully supported by R1** |
| 2 | Tiered notifications by proximity [R1] | Listings go unseen or expire before pickup | Tiered alerts: nearest eligible recipients notified first; widened after delay | In-app notifications; `widenNotifications` cron job | MVP | **Supported by R1** *(Tier radii & 30 min delays are Configurable assumptions)* |
| 3 | Food safety, holding time limits, and spoilage act as operational constraints [R2] | Food spoils before consumption | Hard filters for pickup deadline feasibility and holding time | `travelMinutes + handlingBufferMin <= pickupDeadline`; optional `maxHoldingHours` | MVP | **Supported by R2** *(25 km/h urban speed & 30 min handling buffer are Configurable assumptions)* |
| 4 | One store matched to several pantries to address capacity limits [R7] | Single recipient cannot absorb large surplus batches | Greedy split allocation across ranked eligible recipients | Pure matching algorithm in `matchingPure.js` | MVP | **Fully supported by R7** |
| 5 | Two-sided handover accountability and human confirmation [R1, R11] | Counterparty liability disputes and false completion reporting | Two-sided timestamps: `COLLECTED` by donor at departure, `DELIVERED` with inspected quantity by recipient | `CollectionRecord.collectedAt`, `deliveredAt`; `StatusHistory` | MVP | **Supported by R1, R11** |
| 6 | Listed food must never be counted as recovered food; standard metrics required [R9, R10] | Inconsistent reporting; listed food mistaken for delivered food | Honest impact reporting strictly partitioned per unit (Portions, Kg, Litres, Packets) | Analytics aggregation excluding unverified/failed food; no cross-unit conversion | MVP | **Fully supported by R9, R10** |
| 7 | Donor barriers: storage, cold transport, compliance data scarce [R8] | Food safety risks and lack of handling protocols | Mandatory hygiene declaration, storage condition tags, recipient inspection ack | Zod validation; `safetyDeclaredAt`; `StorageCondition` enum | MVP | **Fully supported by R8** |
| 8 | Platform barriers: trust, behaviour change, heterogeneous actors [R11] | Counterparty distrust and fake accounts | Manual admin verification of organisation legal credentials and FSSAI | `VerificationRecord`, admin audit log, `Feedback` ratings | MVP | **Fully supported by R11** |
| 9 | Platform roles: informing, mobilising, measuring and reporting [R12] | Coordination bottlenecks between donors and charities | Real-time notifications, collector scheduling, verifiable metrics | In-app notification center; `PickupSchedule.collectorType` | MVP | **Fully supported by R12** |
| 10 | Members typically act as donors or recipients; reciprocity rare [R13] | Role confusion from symmetric P2P interfaces | Strict role-based access control (`DONOR`, `RECIPIENT`, `ADMIN`) | Express RBAC middleware; distinct role dashboards | MVP | **Fully supported by R13** |
| 11 | Indian regulatory framework requires registration and hygiene protocols [R15] | Regulatory compliance and municipal alignment | Optional FSSAI licence field for donors; registration number for recipients | `Organisation.fssaiNumber`, `registrationNumber`; admin verification workflow | MVP | **Supported by R15** |
| 12 | Machine learning on food-sharing data raises privacy implications [R14] | Uncontrolled profiling of vulnerable food recipients | Approximate location (~1 km) before acceptance; no black-box ML | Privacy serializer; exact address revealed only upon mutual acceptance | MVP | **Supported by R14** *(Exclusion of ML is an Engineering decision)* |
| 13 | VRP with time windows, multi-depot, split delivery tested on synthetic benchmarks [R3, R4, R5] | Complex multi-stop routes with limited vehicle fleet | Vehicle routing optimization solver | Excluded from MVP; coordinates and time windows stored for future extension | Future | **Insufficient evidence for MVP scale** *(Engineering decision to omit solver)* |
| 14 | Strategic foodbank network design under capacity constraints [R6] | Planning requires empirical demand data | Long-term network facility location planning | Data collection of capacity utilization and transit times | Future | **Insufficient evidence for MVP scale** |
| 15 | Row locking (`SELECT ... FOR UPDATE`), transaction isolation, holds, and rollback | Race conditions and double-allocation under concurrent claims | Transactional row-level locking on `FoodListing` and `DonationRequest` | Prisma `$transaction` with raw SQL `FOR UPDATE` | MVP | **Engineering decision** *(Not a research finding)* |
| 16 | Five-factor scoring formula (weights: 0.35, 0.25, 0.20, 0.10, 0.10) | Multi-criteria ranking of eligible recipients | Transparent, explainable linear scoring function | Pure matching scoring in `matchingPure.js` | MVP | **Configurable assumption** *(Not an empirical paper finding)* |
| 17 | Urban transport parameters (25 km/h speed, 30 min handling buffer, 30 min hold) | Travel and handover duration estimates | Feasibility buffer calculation in Jaipur | `matchingConfig.js` parameters | MVP | **Configurable assumption** *(To be calibrated with municipal data)* |
