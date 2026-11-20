# FoodBridge: Known Limitations, Assumptions & Issues

This document records technical limitations, empirical scope boundaries, and operational assumptions identified during development and automated testing.

---

## 1. Field Testing & Empirical Validation
- **Status:** **Research MVP — Not Yet Field Validated**
- **Detail:** FoodBridge has been thoroughly validated through 136 automated unit and integration tests and a full scripted end-to-end flow (`npm run verify:flow`). However, it has not yet undergone live field testing or municipal agency deployment in Jaipur.
- **Impact:** Real-world traffic congestion, volunteer attendance variance, and physical food temperature variations will require live calibration during pilot trials.

---

## 2. Configurable Operational Parameters (Not Research Findings)
The following numerical parameters are engineering assumptions configured in `server/src/config/matching.js` and `server/src/config/env.js`:
- **Five-factor score weights:** Proximity (0.35), Time to Deadline (0.25), Capacity Need (0.20), Category Preference (0.10), Donor Rating (0.10).
- **Urban travel speed:** Assumed constant at 25 km/h for urban transit across Jaipur.
- **Handling & inspection buffer:** Assumed at 30 minutes for packaging, thermal verification, and loading.
- **Hold expiration timer:** 30 minutes reservation hold before unaccepted offers expire.
- **Tiered notification widening:** 30 minutes before widening geographic reach.
- **Mitigation:** All parameters are isolated in configuration files for easy adjustment once municipal telemetry is collected.

---

## 3. Deliberately Excluded Scope (Non-Goals for MVP)
- **No Vehicle Routing Problem (VRP) Solvers:** Excluded due to lack of municipal non-profit scale justification in peer-reviewed literature (R3, R4, R5). Coordinates and windows are captured for future routing solver plugins.
- **No Black-Box Machine Learning:** Matching recommendations use transparent, deterministic rule-based algorithms with full component breakdowns (R1, R14).
- **No Blockchain / Distributed Ledger:** Handover accountability is achieved via transactional dual-timestamp database records (`COLLECTED` by donor, `DELIVERED` by recipient) without blockchain overhead.
- **No WebSockets / Real-Time Sockets:** In-app notifications and tracking use HTTP auto-polling (30-second interval), eliminating persistent stateful socket connections while maintaining responsive UX.
- **No Fabricated Impact Metrics:** Strict prohibition on cross-unit conversions, meal multipliers, or fabricated carbon offset figures (R9, R10).

---

## 4. Ephemeral Disk & Media Storage in Cloud Environments
- **Issue:** Food photo uploads are stored locally in `./uploads` via Multer.
- **Cloud Limitation:** PaaS providers like Render, Heroku, or container instances use ephemeral filesystems where uploaded photos do not persist across restarts.
- **Resolution for Production:** When deploying to production cloud hosting, replace local disk storage with an S3-compatible object store (e.g., Cloudflare R2, AWS S3, or Supabase Storage).

---

## 5. Free-Tier PaaS Cold Starts
- **Issue:** Free tiers on Render or similar cloud app platforms spin down compute containers after 15 minutes of inactivity.
- **Impact:** Initial request after idle state may take 30–50 seconds to wake up the server container.
- **Mitigation:** Recommended for production to use an always-on instance or a lightweight ping cron job to keep the instance warm.
