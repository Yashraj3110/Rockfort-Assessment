# API Endpoints Reference

Base URL (local): `http://127.0.0.1:8000/api` (or `http://<YOUR_LOCAL_IP>:8000/api` when serving with `php artisan serve --host=0.0.0.0 --port=8000` for mobile devices on the same network)

All authenticated routes require:

```http
Authorization: Bearer <sanctum_token>
Accept: application/json
```

---

## 1. Call Force AI Endpoints

Defined in `backend/routes/api.php`. Uses default `mysql` (`call_force_ai`) Sanctum tokens (`App\Models\User`).

### Authentication

| Method | Endpoint | Auth / Middleware | Description |
| --- | --- | --- | --- |
| `POST` | `/api/login` | Public | Login with `{ email, password }`; returns Sanctum token, user, roles, permissions |
| `POST` | `/api/logout` | `auth:sanctum` | Revoke current access token |
| `GET` | `/api/user` | `auth:sanctum` | Get currently authenticated user |

### Admin — Users, Roles & Permissions

| Method | Endpoint | Auth / Middleware | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/users` | `auth:sanctum`, `role:Super Admin` | List users with roles |
| `PUT` | `/api/admin/users/{user}/role` | `auth:sanctum`, `role:Super Admin` | Update user role |
| `GET` | `/api/admin/roles` | `auth:sanctum`, `role:Super Admin` | List roles and permissions |
| `PUT` | `/api/admin/roles/{role}/permissions` | `auth:sanctum`, `role:Super Admin` | Update permissions for a role |

### Dashboard

| Method | Endpoint | Auth / Middleware | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard` | `auth:sanctum`, `can:view_dashboard` | Basic dashboard endpoint |
| `GET` | `/api/dashboard/summary` | `auth:sanctum`, `can:view_dashboard` | KPI summary metrics |
| `GET` | `/api/dashboard/monthly-finance` | `auth:sanctum`, `can:view_dashboard` | Monthly revenue vs cost data |
| `GET` | `/api/dashboard/recent-transactions` | `auth:sanctum`, `can:view_dashboard` | Recent call/payment transactions |

### Organizations

| Method | Endpoint | Auth / Middleware | Description |
| --- | --- | --- | --- |
| `GET` | `/api/organizations` | `auth:sanctum`, `can:view_organizations` | List/filter organizations |
| `GET` | `/api/organizations/export` | `auth:sanctum`, `can:view_organizations` | Export organizations CSV |
| `GET` | `/api/organizations/{organization}` | `auth:sanctum`, `can:view_organizations` or `can:manage_organizations` | Show organization details |
| `POST` | `/api/organizations` | `auth:sanctum`, `can:manage_organizations` | Create organization |
| `PUT` | `/api/organizations/{organization}` | `auth:sanctum`, `can:manage_organizations` | Update organization |
| `DELETE` | `/api/organizations/{organization}` | `auth:sanctum`, `can:manage_organizations` | Delete organization |
| `PATCH` | `/api/organizations/{organization}/status` | `auth:sanctum`, `can:manage_organizations` | Update organization status |
| `POST` | `/api/organizations/bulk-action` | `auth:sanctum` | Bulk action on organizations |

### AI Agents

| Method | Endpoint | Auth / Middleware | Description |
| --- | --- | --- | --- |
| `GET` | `/api/agents` | `auth:sanctum`, `can:view_agents` | List AI agents |
| `GET` | `/api/agents/export` | `auth:sanctum`, `can:view_agents` | Export AI agents |
| `GET` | `/api/agents/{aiAgent}` | `auth:sanctum`, `can:view_agents` | Show AI agent details |
| `POST` | `/api/agents` | `auth:sanctum`, `can:manage_agents` | Create AI agent |
| `PUT` | `/api/agents/{aiAgent}` | `auth:sanctum`, `can:manage_agents` | Update AI agent |
| `DELETE` | `/api/agents/{aiAgent}` | `auth:sanctum`, `can:manage_agents` | Delete AI agent |
| `PATCH` | `/api/agents/{aiAgent}/status` | `auth:sanctum`, `can:manage_agents` | Update AI agent status |

### Packages, Wallets & Stripe Payments

| Method | Endpoint | Auth / Middleware | Description |
| --- | --- | --- | --- |
| `GET` | `/api/packages` | `auth:sanctum` | List credit packages |
| `POST` | `/api/packages` | `auth:sanctum` | Create credit package |
| `GET` | `/api/packages/{package}` | `auth:sanctum` | Show package details |
| `PUT` / `PATCH` | `/api/packages/{package}` | `auth:sanctum` | Update package |
| `DELETE` | `/api/packages/{package}` | `auth:sanctum` | Delete package |
| `GET` | `/api/organizations/{organization}/wallet` | `auth:sanctum` | Get organization wallet balance |
| `GET` | `/api/organizations/{organization}/wallet/transactions` | `auth:sanctum` | List wallet transactions |
| `POST` | `/api/organizations/{organization}/wallet/adjust` | `auth:sanctum` | Manually adjust wallet credits |
| `POST` | `/api/organizations/{organization}/checkout` | `auth:sanctum` | Create Stripe Checkout session |
| `GET` | `/api/organizations/{organization}/payments` | `auth:sanctum` | Get organization payment history |
| `POST` | `/api/stripe/webhook` | `auth:sanctum` | Stripe webhook handler (idempotent wallet credit) |

### Call Transactions

| Method | Endpoint | Auth / Middleware | Description |
| --- | --- | --- | --- |
| `GET` | `/api/transactions` | `auth:sanctum`, `can:view_transactions` | Basic transactions endpoint |
| `GET` | `/api/call-transactions` | `auth:sanctum` | List call transactions |
| `POST` | `/api/call-transactions` | `auth:sanctum` | Create call transaction |
| `GET` | `/api/call-transactions/summary` | `auth:sanctum` | Call transaction summary |
| `GET` | `/api/call-transactions/organization-summary` | `auth:sanctum` | Per-organization call summary |
| `GET` | `/api/call-transactions/export` | `auth:sanctum` | Export call transactions |

### Outbound Campaigns

| Method | Endpoint | Auth / Middleware | Description |
| --- | --- | --- | --- |
| `GET` | `/api/campaigns` | `auth:sanctum`, `can:manage_campaigns` | List campaigns |
| `POST` | `/api/campaigns` | `auth:sanctum`, `can:manage_campaigns` | Create campaign |
| `GET` | `/api/campaigns/{campaign}` | `auth:sanctum`, `can:manage_campaigns` | Show campaign details |
| `POST` | `/api/campaigns/{campaign}/contacts/import` | `auth:sanctum`, `can:manage_campaigns` | Import contacts (E.164 validation & dedup) |
| `GET` | `/api/campaigns/{campaign}/contacts` | `auth:sanctum`, `can:manage_campaigns` | List campaign contacts |
| `GET` | `/api/campaigns/{campaign}/progress` | `auth:sanctum`, `can:manage_campaigns` | Campaign execution progress |
| `POST` | `/api/campaigns/{campaign}/start` | `auth:sanctum`, `can:manage_campaigns` | Start campaign (dispatches queue jobs) |
| `POST` | `/api/campaigns/{campaign}/pause` | `auth:sanctum`, `can:manage_campaigns` | Pause campaign |
| `POST` | `/api/campaigns/{campaign}/resume` | `auth:sanctum`, `can:manage_campaigns` | Resume campaign |
| `POST` | `/api/campaigns/{campaign}/stop` | `auth:sanctum`, `can:manage_campaigns` | Stop campaign |
| `GET` | `/api/campaigns/{campaign}/export` | `auth:sanctum`, `can:manage_campaigns` | Export campaign report |

---

## 2. HomeEase Endpoints

Defined in `backend/routes/HomeEase/api.php`. Uses the `homeease` DB connection and `UseHomeEaseSanctum` middleware (`App\Models\HomeEase\PersonalAccessToken` + `App\Models\HomeEase\Customer`).

### Customer OTP Authentication & Profile

| Method | Endpoint | Auth / Middleware | Request / Query | Notes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/homeease/send-otp` | Public (`throttle:3,1`) | `{ "phone": "+919876543210" }` | Sends fixed OTP `123456` (returned in `development_otp` in `local` env) |
| `POST` | `/api/homeease/verify-otp` | Public (`throttle:5,1`) | `{ "phone": "+919876543210", "otp": "123456" }` | Verifies OTP, creates/loads `Customer`, returns `{ token, customer }` |
| `GET` | `/api/homeease/me` | `auth:sanctum` | — | Returns authenticated `customer` |
| `PUT` | `/api/homeease/me` | `auth:sanctum` | `{ "name": "John Doe", "email": "john@example.com" }` | Updates customer name and optional email |
| `POST` | `/api/homeease/logout` | `auth:sanctum` | — | Revokes current Sanctum access token |

### Service Catalogue

| Method | Endpoint | Auth / Middleware | Request / Query | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/homeease/cities` | Public | — | Lists active service cities |
| `GET` | `/api/homeease/categories` | Public | — | Lists active service categories with active `services_count` |
| `GET` | `/api/homeease/services` | Public | `?category_id=&featured=&search=&per_page=` | Paginated active services (`per_page` max `100`) |
| `GET` | `/api/homeease/services/{id}` | Public | — | Individual active service with category |

### Saved Customer Addresses

| Method | Endpoint | Auth / Middleware | Request / Query | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/homeease/addresses` | `auth:sanctum` | — | List logged-in customer's addresses |
| `POST` | `/api/homeease/addresses` | `auth:sanctum` | `{ city_id, label, contact_name, contact_phone, address_line, landmark?, postal_code, is_default? }` | Creates address; first address or `is_default: true` becomes default |
| `PUT` | `/api/homeease/addresses/{id}` | `auth:sanctum` | Partial/full address fields | Updates customer's address |
| `PATCH` | `/api/homeease/addresses/{id}/default` | `auth:sanctum` | — | Marks address as default |
| `DELETE` | `/api/homeease/addresses/{id}` | `auth:sanctum` | — | Deletes address (reassigns default if needed) |

### Slots, Bookings, Cancellation & Reviews

| Method | Endpoint | Auth / Middleware | Request / Query | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/homeease/available-slots` | Public | `?service_id=1&city_id=1&date=YYYY-MM-DD` | Returns conflict-free future slots for active professionals in that city |
| `GET` | `/api/homeease/bookings` | `auth:sanctum` | `?status=upcoming\|pending\|assigned\|in_progress\|completed\|cancelled` | Lists customer bookings with `items`, `professional`, `address`, `review` |
| `POST` | `/api/homeease/bookings` | `auth:sanctum` | `{ address_id, booking_date, start_time, service_ids: [1], professional_id?, customer_notes? }` | Auto-assigns highest-rated free pro using `lockForUpdate()`; returns `201` or `409` on slot conflict |
| `GET` | `/api/homeease/bookings/{id}` | `auth:sanctum` | — | Full booking details for the owning customer |
| `POST` | `/api/homeease/bookings/{id}/cancel` | `auth:sanctum` | `{ "cancellation_reason": "..." }` | Cancels `pending` or `assigned` bookings; returns `422` otherwise |
| `POST` | `/api/homeease/bookings/{id}/review` | `auth:sanctum` | `{ "rating": 5, "review": "Great service!" }` | Allowed once on `completed` bookings; updates professional's `rating` and `total_reviews` |
