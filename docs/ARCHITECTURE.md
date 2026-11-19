# FoodBridge: System Architecture

## 1. High-Level System Architecture

```mermaid
flowchart TD
  subgraph Client["Client (React SPA)"]
    UI["Tailwind UI Components"]
    State["Auth & Location Context"]
    Maps["Leaflet / OpenStreetMap"]
    APIClient["Axios HTTP Client"]
  end

  subgraph Server["Server (Node.js / Express)"]
    Router["Express Router & Route Handlers"]
    AuthMW["Auth & RBAC Middleware"]
    ValidateMW["Zod Validation Middleware"]
    ServiceLayer["Service Layer (Business Logic)"]
    MatchingEngine["Matching & Allocation Engine"]
    CronJobs["node-cron Background Jobs"]
  end

  subgraph Database["Database (PostgreSQL + Prisma)"]
    Prisma["Prisma ORM Client"]
    Postgres[("PostgreSQL Database")]
  end

  UI --> State
  UI --> Maps
  UI --> APIClient
  APIClient -->|JSON REST / Cookie Auth| Router
  Router --> AuthMW --> ValidateMW --> ServiceLayer
  ServiceLayer --> MatchingEngine
  CronJobs --> ServiceLayer
  ServiceLayer --> Prisma --> Postgres
```

## 2. Listing & Request Lifecycle State Machine

```mermaid
stateDiagram-v2
  [*] --> DRAFT: Donor creates listing
  DRAFT --> AVAILABLE: Safety declared & published
  AVAILABLE --> FULLY_ALLOCATED: All quantity requested/held
  AVAILABLE --> EXPIRED: Deadline passed
  AVAILABLE --> CANCELLED: Donor cancels

  state "DonationRequest Lifecycle" as RequestFlow {
    [*] --> REQUESTED: Initiated by Donor offer or Recipient request
    REQUESTED --> ACCEPTED: Counterpart accepts (Inspection ack required)
    REQUESTED --> DECLINED: Counterpart declines
    REQUESTED --> CANCELLED: Initiator cancels
    REQUESTED --> EXPIRED: Hold expires (30 min)
    ACCEPTED --> PICKUP_SCHEDULED: Pickup window & collector assigned
    PICKUP_SCHEDULED --> COLLECTED: Donor confirms dispatch
    COLLECTED --> DELIVERED: Recipient confirms receipt & quantity
    PICKUP_SCHEDULED --> FAILED: Handover failure (Reason required)
    COLLECTED --> FAILED: Inspection failed (Food rejected)
  }

  FULLY_ALLOCATED --> COMPLETED: All requests delivered or resolved
  FULLY_ALLOCATED --> AVAILABLE: Holds released / requests cancelled
```

## 3. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
  Organisation ||--o{ User : employs
  Organisation ||--o| DonorProfile : has
  Organisation ||--o| RecipientProfile : has
  Organisation ||--o{ FoodListing : lists
  Organisation ||--o{ DonationRequest : claims
  Organisation ||--o{ VerificationRecord : submits

  RecipientProfile ||--o{ RecipientCapacity : defines
  RecipientProfile ||--o{ RecipientCategory : prefers
  FoodCategory ||--o{ RecipientCategory : categorized_by
  FoodCategory ||--o{ FoodListing : classifies

  FoodListing ||--o{ DonationRequest : divides_into
  FoodListing ||--o{ Match : suggests

  DonationRequest ||--o| PickupSchedule : scheduled_with
  DonationRequest ||--o| CollectionRecord : tracked_in
  DonationRequest ||--o{ StatusHistory : logs
  DonationRequest ||--o{ Feedback : receives
  DonationRequest ||--o{ IssueReport : flags

  User ||--o{ Notification : receives
  User ||--o{ AdminAction : executes
  User ||--o{ IssueReport : files
```

## 4. Key Architectural Guarantees

1. **Transactional Integrity & Concurrency:**
   All allocation operations (creating a request, accepting an offer, hold expiration) run in a PostgreSQL database transaction (`prisma.$transaction`) with `SELECT ... FOR UPDATE` row locks on the parent `FoodListing`.
2. **Partial Unique Index:**
   A partial unique index on `(listingId, recipientOrgId)` where `status IN ('REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED')` strictly prevents duplicate active claims by the same organisation.
3. **Data Privacy by Design:**
   Serializers enforce that exact address lines and coordinator phone numbers are scrubbed from public listings and unaccepted offers. Counterpart details are only released when a request is in `ACCEPTED`, `PICKUP_SCHEDULED`, `COLLECTED`, or `DELIVERED` status.
