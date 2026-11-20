# FoodBridge REST API Specification

**Base URL:** `/api/v1`

## Standard Error Response Format

All error responses from the FoodBridge API conform to the following schema:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable summary of the error",
    "details": [
      {
        "path": "quantity",
        "message": "Must be positive"
      }
    ]
  }
}
```

### Standard Error Codes & HTTP Statuses
- `VALIDATION_ERROR` (400): Request payload, query, or path parameter failed Zod validation.
- `UNAUTHENTICATED` (401): Missing, expired, or invalid JWT access token.
- `FORBIDDEN` (403): User lacks the required role or does not own the requested resource.
- `NOT_FOUND` (404): Resource not found, or inaccessible to the requester.
- `CONFLICT` / `ILLEGAL_TRANSITION` (409): State machine transition rule violated.
- `CAPACITY_EXCEEDED` (409): Recipient daily capacity limit reached.
- `QUANTITY_EXCEEDED` (409): Surplus allocation exceeds available quantity.
- `RATE_LIMITED` (429): IP exceeded rate limit window.
- `INTERNAL` (500): Server error. Stack traces are omitted in responses.

---

## Route Summary Matrix

| Module | Method & Route | Auth Required | Roles | Description |
|---|---|---|---|---|
| **Health** | `GET /health` | No | Any | Liveness health check |
| **Auth** | `POST /api/v1/auth/register` | No | Public | Register user & organisation (PENDING verification) |
| | `POST /api/v1/auth/login` | No | Public | Authenticate user; returns access token & sets refresh cookie |
| | `POST /api/v1/auth/refresh` | Cookie | Any | Rotate refresh token and issue new access token |
| | `POST /api/v1/auth/logout` | Cookie | Any | Revoke refresh token and clear cookie |
| | `GET /api/v1/auth/me` | Yes | Any | Return profile of currently authenticated user |
| **Profile** | `PATCH /api/v1/users/me` | Yes | Any | Update user name, phone, password |
| | `GET /api/v1/organisations/me` | Yes | Any | Get caller's organisation profile |
| | `PATCH /api/v1/organisations/me`| Yes | DONOR, RECIPIENT | Update organisation details |
| | `PUT /api/v1/recipients/me/capacities` | Yes | RECIPIENT | Update daily per-unit capacities |
| | `PUT /api/v1/recipients/me/categories` | Yes | RECIPIENT | Update preferred/accepted food categories |
| | `PATCH /api/v1/recipients/me/settings` | Yes | RECIPIENT | Update service radius and active status |
| **Verification** | `POST /api/v1/verification` | Yes | DONOR, RECIPIENT | Submit verification documentation |
| | `GET /api/v1/verification/admin/queue` | Yes | ADMIN | List pending organisation verifications |
| | `POST /api/v1/verification/admin/:id/decision` | Yes | ADMIN | Approve/reject/suspend organisation |
| **Categories** | `GET /api/v1/categories` | No | Any | List all food categories |
| | `PATCH /api/v1/admin/categories/:id` | Yes | ADMIN | Update maxHoldingHours |
| **Listings** | `POST /api/v1/listings` | Yes | DONOR (Verified) | Create a surplus listing (requires safety declaration) |
| | `GET /api/v1/listings` | No/Yes | Any | List listings (approximate locations for public) |
| | `GET /api/v1/listings/:id` | No/Yes | Any | Listing detail (exact location only for accepted counterpart) |
| | `PATCH /api/v1/listings/:id` | Yes | DONOR (Owner) | Update listing (allowed if no active accepted claims) |
| | `POST /api/v1/listings/:id/publish` | Yes | DONOR (Owner) | Publish DRAFT listing to AVAILABLE |
| | `POST /api/v1/listings/:id/cancel` | Yes | DONOR (Owner) | Cancel listing and release quantity holds |
| | `POST /api/v1/listings/:id/photos` | Yes | DONOR (Owner) | Upload food photo |
| **Matching** | `POST /api/v1/listings/:id/matches` | Yes | DONOR (Owner), ADMIN | Compute suggestions and proposed split plan |
| | `GET /api/v1/listings/:id/matches` | Yes | DONOR (Owner), ADMIN | Retrieve latest stored matching suggestions |
| | `POST /api/v1/listings/:id/offers` | Yes | DONOR (Owner) | Send batch offers to selected recipients |
| **Requests** | `POST /api/v1/listings/:id/requests` | Yes | RECIPIENT (Verified) | Claim listing quantity (requires inspection ack) |
| | `GET /api/v1/requests` | Yes | DONOR, RECIPIENT | List organisation's donation requests |
| | `GET /api/v1/requests/:id` | Yes | Counterparts | View request details and timeline |
| | `POST /api/v1/requests/:id/accept` | Yes | Counterpart | Accept pending offer or request |
| | `POST /api/v1/requests/:id/decline`| Yes | Counterpart | Decline request with reason |
| | `POST /api/v1/requests/:id/cancel` | Yes | Initiator | Cancel request |
| **Pickup** | `PUT /api/v1/requests/:id/pickup` | Yes | Counterparts | Schedule pickup time window and collector |
| **Handover** | `POST /api/v1/requests/:id/collected` | Yes | DONOR | Confirm food left donor premises |
| | `POST /api/v1/requests/:id/delivered` | Yes | RECIPIENT | Confirm food delivered and accepted on inspection |
| | `POST /api/v1/requests/:id/failed` | Yes | Counterparts | Mark handover failed with mandatory reason |
| **Feedback** | `POST /api/v1/requests/:id/feedback` | Yes | Counterparts | Submit 1..5 rating & review |
| **Reports** | `POST /api/v1/reports` | Yes | Any | File issue report (e.g., UNSAFE_FOOD) |
| **Admin Oversight** | `GET /api/v1/admin/stats` | Yes | ADMIN | Platform overview metrics |
| | `GET /api/v1/admin/users` | Yes | ADMIN | Paginated users list with search & role filter |
| | `GET /api/v1/admin/organisations` | Yes | ADMIN | Paginated organisations list with filter |
| | `POST /api/v1/admin/organisations/:id/suspend` | Yes | ADMIN | Suspend organisation (mandatory reason) |
| | `GET /api/v1/admin/listings` | Yes | ADMIN | Listings oversight list |
| | `POST /api/v1/admin/listings/:id/suspend` | Yes | ADMIN | Suspend/quarantine listing (mandatory reason) |
| | `GET /api/v1/admin/reports` | Yes | ADMIN | List and filter issue reports |
| | `POST /api/v1/admin/reports/:id/resolve` | Yes | ADMIN | Resolve/review issue report |
| | `GET /api/v1/admin/actions` | Yes | ADMIN | Immutable administrative audit log |
| **Notifications** | `GET /api/v1/notifications` | Yes | Any | Get user notifications (polled every 30s) |
| | `POST /api/v1/notifications/:id/read` | Yes | Any | Mark notification as read |
| | `POST /api/v1/notifications/read-all` | Yes | Any | Mark all as read |
| **Analytics** | `GET /api/v1/analytics/platform` | No | Public | Public transparency metrics per unit |
| | `GET /api/v1/analytics/summary` | Yes | DONOR, RECIPIENT | View organisation impact totals per unit |
| | `GET /api/v1/admin/analytics/summary` | Yes | ADMIN | Platform-wide operational velocity metrics |
| | `GET /api/v1/admin/analytics/timeseries` | Yes | ADMIN | Grouped time series metrics (interval=day\|week) |
