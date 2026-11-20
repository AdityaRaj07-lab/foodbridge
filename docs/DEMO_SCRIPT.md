# FoodBridge Jaipur: 6–8 Minute Demonstration Script

> **Purpose:** Presentation and demonstration walkthrough guide for the FoodBridge research-to-implementation MVP in Jaipur, Rajasthan (`Asia/Kolkata` timezone).
> **Mandatory Research Invariant:** Exclusively for direct human consumption (never animal feed or composting; cf. R1). FoodBridge does not certify food safety; all transfers require physical inspection at handover.

---

## Demo Credentials Summary
> **Security Note:** Demo logins are printed directly in the terminal during database seeding (`npm run seed`). Do not display hardcoded credentials in presentation UI.

- **Platform Admin:** `admin@foodbridge.local` (Password: see seed output)
- **Donor 1 (Jaipur Heritage Caterers, C Scheme):** `donor1@foodbridge.local` (Password: see seed output)
- **Donor 2 (Grand Vaishali Banquet, Vaishali Nagar):** `donor2@foodbridge.local` (Password: see seed output)
- **Recipient 1 (Robin Hood Army Jaipur, C Scheme):** `recipient1@foodbridge.local` (Password: see seed output)
- **Recipient 2 (Mansarovar Seva Rasoi, Mansarovar):** `recipient2@foodbridge.local` (Password: see seed output)
- **Recipient 3 (Vaishali Hope Shelter, Vaishali Nagar):** `recipient3@foodbridge.local` (Password: see seed output)

---

## 1. Landing Page (0:00 – 0:45)
- **Action:** Open `http://localhost:5173/` in the browser.
- **Key Talking Points:**
  - Highlight the core mission: Local surplus food recovery connecting verified food businesses with community kitchens in Jaipur.
  - Point out the **Exclusively for Direct Human Consumption** guarantee badge.
  - Point out the persistent footer disclaimer: *"FoodBridge does not certify food safety. All transfers require recipient physical inspection at handover."*
  - Briefly click **Browse Surplus** to show public discovery: approximate location pins (~1 km radius) and privacy preservation before matching acceptance.

---

## 2. Donor Login & 40-Portion Surplus Listing (0:45 – 2:00)
- **Action:**
  1. Click **Login** and sign in as Donor 1 (`donor1@foodbridge.local`).
  2. Navigate to the **Donor Dashboard** (`/donor`).
  3. Click **+ Create Listing** (`/donor/listings/new`).
- **Form Inputs (Section 8.5 Worked Benchmark):**
  - **Title:** `Worked Example: 40 Banquet Portions [DEMO DATA]`
  - **Category:** `Cooked meals`
  - **Total Quantity:** `40`
  - **Unit:** `PORTIONS`
  - **Storage Condition:** `HOT_HELD`
  - **Is Vegetarian:** Checked
  - **Pickup Window:** Safe deadline at 19:00 (2.5 hours remaining).
  - **Location:** 18 Bhagwan Das Road, C Scheme, Jaipur.
- **Highlight Privacy & Safety Protocol:**
  - Note the mandatory **Food Safety Declaration** checkbox: The donor explicitly certifies hygienic preparation in a commercial kitchen and temperature maintenance. Without this, publishing is blocked.
  - Publish the listing. It transitions to `AVAILABLE`.

---

## 3. Explainable Matching Engine & Split Allocation (2:00 – 3:30)
- **Action:**
  1. From the Donor Listing detail, click **Find Matching Recipients** (`/donor/listings/:id/matching`).
  2. The pure rule-based matching engine runs (Section 8.5 worked example):
- **Demonstrate Transparent Scoring & Constraints:**
  - **Hard Constraints (7 Filters):** Verifies verification status, active food acceptance, category preference (`Cooked meals`), positive remaining daily capacity in `Asia/Kolkata`, deadline feasibility, travel speed buffer (25 km/h urban speed + 30m handling), and service radius.
  - **5-Factor Explainable Score:** Proximity (30%), Capacity Fit (25%), Deadline Urgency (20%), Category Affinity (15%), Reliability/Rating (10%).
  - **Explainable Ranking Breakdown:**
    - **Recipient C (Vaishali Hope Shelter, 2 km, capacity 10):** Score `0.706` → Allocated **10 portions**.
    - **Recipient A (Robin Hood Army, 3 km, capacity 15):** Score `0.704` → Allocated **15 portions**.
    - **Recipient B (Mansarovar Seva Rasoi, 6 km, capacity 20):** Score `0.636` → Allocated **15 portions** (remaining balance).
  - **Total Split Plan:** 10 + 15 + 15 = 40 portions distributed across 3 organisations (Lowrey & Boyer 2024 [R7]).
  - Click **Send Offers / Reserve Requests** to lock transactional allocations under row-level database locking.

---

## 4. Recipient Inspection Acceptance & Privacy Release (3:30 – 4:30)
- **Action:**
  1. Open an incognito/separate browser window or switch accounts to Recipient 1 (`recipient1@foodbridge.local`).
  2. Go to **Recipient Dashboard** (`/recipient`).
  3. Open the pending request for 15 portions.
- **Demonstrate Privacy-by-Default:**
  - Before acceptance: Street address is hidden; only neighborhood area (`C Scheme`) and approximate coordinates (~1 km) are shown.
  - Acknowledge mandatory inspection: Recipient checks *"I acknowledge physical inspection at handover."*
  - Donor accepts the transfer.
  - **Instant Privacy Disclosure:** Exact street address (`18 Bhagwan Das Road, Exact Kitchen 3`) and donor contact phone are revealed.

---

## 5. Logistics: Pickup Scheduling & Two-Sided Handover (4:30 – 5:30)
- **Action:**
  1. **Pickup Scheduling:** Recipient schedules designated collector (e.g., Staff Member `Sunil`, phone `9829000010`) within the deadline window. Request transitions to `PICKUP_SCHEDULED`.
  2. **Handover Leg A (COLLECTED):** Donor confirms departure from premises with timestamp: status transitions to `COLLECTED`.
  3. **Handover Leg B (DELIVERED):** Recipient receives the food, conducts organoleptic physical inspection (steam, temperature, cleanliness), inputs inspected quantity (`15 portions`), checks inspection confirmation, and clicks **Confirm Delivery**.
  4. Listing automatically transitions to `COMPLETED` once all allocated requests are fulfilled.
  5. Both sides submit 5-star feedback rating and culinary comments.

---

## 6. Admin Oversight & Incident Triage Queue (5:30 – 6:30)
- **Action:**
  1. Log in as Platform Admin (`admin@foodbridge.local`).
  2. Navigate to **Admin Control Center** (`/admin`).
- **Demonstrate Governance Capabilities:**
  - **Jaipur Platform Statistics:** Total users, verified organisations, active listings, and unreviewed issue reports.
  - **Incident Resolution:** View triage queue for food safety or quantity mismatch reports. Show resolution actions.
  - **Suspension Controls:** Demonstrate organisation or listing suspension with mandatory audited reason (stored immutably in `AdminAction` audit log).

---

## 7. Honest Impact Analytics (6:30 – 7:30)
- **Action:**
  1. Click **Analytics** in the main navigation (`/analytics`).
- **Demonstrate Transparent Accounting Principles (Section 11):**
  - **Strict Per-Unit Isolation:** Show four segregated cards: `PORTIONS`, `KG`, `LITRES`, `PACKETS`. Point out that numbers are NEVER combined or converted (e.g. portions are never added to kilograms).
  - **Accessible SVG Bar Charts:** Horizontal and vertical visual breakdown of the recovery funnel: `Listed` → `Requested` → `Collected` → `Delivered` alongside adjacent tables of exact measurements.
  - **Operational Turnaround:** Average time from Listing → Acceptance (matching turnaround) and Acceptance → Delivery (physical transit).
  - **Include Demo Toggle:** Toggle the checkbox to show how simulated test data is clearly labelled with `[DEMO DATA]` badges.
  - Highlight the platform guarantee: *"Measured values only; no estimates. Never converts or aggregates across units. No fabricated carbon or hunger indices."*

---

## 8. Conclusion & Audience Q&A (7:30 – 8:00)
- Summarize: Tested architecture with 136 automated tests, pure explainable matching, two-sided accountability, verified Jaipur seed data, and honest transparent impact reporting.
