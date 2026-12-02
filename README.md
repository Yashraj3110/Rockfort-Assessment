# Rockfort Assessment — Call Force AI & HomeEase

Monorepo containing two full-stack applications sharing a single Laravel backend (`backend/`):

1. **Call Force AI** (`Call Force AI/` + `backend/`) — Multi-tenant AI voice-calling SaaS dashboard (Organizations, AI Agents, Credit Packages, Wallets, Stripe Checkout, Call Transactions, and Outbound Campaigns).
2. **HomeEase** (`mobile-app/` + `backend/`) — React Native (Expo Router) home-services marketplace with OTP login, Service Catalogue, Saved Addresses, Slot Availability, Auto-Assigned Bookings, Cancellation, and Ratings & Reviews.

> Full API reference: [API_ENDPOINTS.md](./API_ENDPOINTS.md)

---

## Prerequisites

- PHP 8.4+ & Composer
- MySQL 8.0+
- Node.js (LTS) & npm

---

## Setup in Under 10 Commands

Create two MySQL databases (`call_force_ai` and `homeease`), then run:

```bash
# 1. Backend dependencies & environment
cd backend && composer install && copy .env.example .env && php artisan key:generate

# 2. Configure MySQL in backend/.env (set DB_DATABASE=call_force_ai and HOMEEASE_DB_DATABASE=homeease), then run ALL migrations
php artisan migrate && php artisan migrate --path=database/migrations/HomeEase

# 3. Seed ALL data for both Call Force AI and HomeEase (run each once)
php artisan db:seed && php artisan db:seed --class="Database\Seeders\HomeEase\HomeEaseSeeder" && php artisan db:seed --class="Database\Seeders\HomeEase\ProfessionalSeeder"

# 4. Start Laravel API server (Terminal 1) and queue worker for Call Force AI campaigns (Terminal 2)
php artisan serve
php artisan queue:work

# 5. Start Call Force AI Web Dashboard (Terminal 3)
cd "../Call Force AI" && npm install && npm run dev

# 6. Start HomeEase Mobile / Web App (Terminal 4)
cd ../mobile-app && npm install && npx expo start
```

> **macOS / Linux:** Use `cp .env.example .env` instead of `copy .env.example .env`.
>
> **Android Emulator API URL:** Override the mobile API base URL if needed with `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api/homeease npx expo start`. Default is `http://127.0.0.1:8000/api/homeease`.

### Environment Variables Summary (`backend/.env`)

```env
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=call_force_ai
DB_USERNAME=root
DB_PASSWORD=

HOMEEASE_DB_HOST=127.0.0.1
HOMEEASE_DB_PORT=3306
HOMEEASE_DB_DATABASE=homeease
HOMEEASE_DB_USERNAME=root
HOMEEASE_DB_PASSWORD=

QUEUE_CONNECTION=database
```

---

## Test Logins & Credentials

### 1. Call Force AI (`http://localhost:5173`)

Seeded by `DatabaseSeeder` (`backend/database/seeders/DatabaseSeeder.php`):

| Field | Value |
| --- | --- |
| **Email** | `test@example.com` |
| **Password** | `password` |

> **Note on Roles & Permissions:** `DatabaseSeeder` creates `test@example.com` without assigning a Spatie role. To test `role:Super Admin` or `can:*` protected routes (e.g. `/api/admin/*`, `/api/organizations`, `/api/agents`, `/api/campaigns`), assign the `Super Admin` role in `php artisan tinker`:
>
> ```php
> $role = \Spatie\Permission\Models\Role::firstOrCreate(['name' => 'Super Admin', 'guard_name' => 'web']);
> \App\Models\User::where('email', 'test@example.com')->first()?->assignRole($role);
> ```

### 2. HomeEase (`http://localhost:8081` or Expo Go)

Uses phone + fixed development OTP (`backend/app/Http/Controllers/Api/HomeEase/AuthController.php`):

| Field | Value |
| --- | --- |
| **Phone** | Any valid E.164 number, e.g. `+919876543210` (or 10-digit Indian number `9876543210`, auto-formatted to `+919876543210`) |
| **OTP** | `123456` (fixed local development OTP; customer account is auto-created on first verify) |

---

## Decisions (What Was Chosen, Skipped, and Why)

- **Isolated Dual-Database & Scoped Sanctum Auth:** HomeEase uses its own `homeease` MySQL connection (`personal_access_tokens`, `customers`, `bookings`, etc.) while Call Force AI stays on the default `mysql` connection (`call_force_ai`). Instead of globally changing `Sanctum::$personalAccessTokenModel` (which would break Call Force AI auth), `UseHomeEaseSanctum` middleware temporarily switches Sanctum to `App\Models\HomeEase\PersonalAccessToken` and clears `sanctum.guard` only for `/api/homeease/*` routes, restoring previous settings in `finally`.
- **Pessimistic Row Locking & Auto-Assignment for Bookings:** `BookingController::store` runs inside a `homeease` transaction, locks eligible `professionals` rows in ascending `id` order via `lockForUpdate()` (preventing deadlocks), checks overlapping active bookings (`pending`, `assigned`, `in_progress`), and assigns the highest-rated free professional automatically—returning `409 Conflict` if the last professional for that slot was just taken.
- **Fixed Development OTP (`123456`) Instead of SMS Gateway:** Kept OTP fixed at `123456` (exposed as `development_otp` only when `APP_ENV=local`) to make local testing deterministic without third-party SMS keys.
- **Expo Router `(tabs)` + Root `Stack` Navigation:** Moved bottom-tab screens (`Home`, `Bookings`, `Offers`, `Profile`) under `src/app/(tabs)/` and kept `services`, `service/[id]`, `booking`, `booking/[id]`, `addresses`, and `login` on the root `Stack` so deep pushes, back navigation, and route params reset reliably.
- **What Was Skipped:**
  - **Live Payment Gateway for HomeEase:** Bookings default to `payment_status = pending` without integrating Razorpay/Stripe checkout on the mobile booking screen (Stripe Checkout is implemented on Call Force AI).
  - **HomeEase Admin Panel & Push/SMS Notifications:** Focused on the customer mobile/web booking lifecycle, profile editing, address management, cancellations, and completed-booking reviews.
  - **Production OTP Delivery & Automated Mobile E2E Tests:** Skipped SMS provider integration and Detox/Maestro mobile UI tests; verified backend auth, concurrency/double-booking, and review flows with Laravel kernel HTTP tests and `tsc --noEmit` + Metro bundle exports.
