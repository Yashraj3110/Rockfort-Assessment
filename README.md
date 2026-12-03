# Rockfort Assessment – Call Force AI & HomeEase

This repository contains two applications developed for the Rockfort Full Stack Developer assessment. Both use the same Laravel backend, but each application has its own database and frontend.

### Applications

**Call Force AI** (`Call Force AI/`)

A web dashboard for managing an AI calling platform. It includes organization and agent management, credit packages, wallets, Stripe payments, call transactions, and outbound campaigns.

**HomeEase** (`mobile-app/`)

A home services booking application built with React Native and Expo. Customers can browse services, manage addresses, check available slots, book services, cancel bookings, and submit reviews.

The API endpoints are documented in [API_ENDPOINTS.md](./API_ENDPOINTS.md).

---

## Requirements

Install the following before running the project:

- PHP 8.4 or later
- Composer
- MySQL 8.0 or later
- Node.js (LTS)
- npm

---

## Backend Environment

The following database settings are used in `backend/.env`:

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

Update the credentials according to your local MySQL setup.

---

## Running the Project Locally

Create two MySQL databases:

- `call_force_ai`
- `homeease`

### 1. Set up the Laravel backend

Open a terminal and run:

```bash
cd backend
composer install
copy .env.example .env
php artisan key:generate
```

Configure the database credentials in `backend/.env`. The default database should be `call_force_ai`, and the HomeEase connection should point to `homeease`.

### 2. Run migrations and seeders

Run the migrations for both applications:

```bash
php artisan migrate
php artisan migrate --path=database/migrations/HomeEase
```

Seed the Call Force AI data and then the HomeEase data:

```bash
php artisan db:seed
php artisan db:seed --class="Database\Seeders\HomeEase\HomeEaseSeeder"
php artisan db:seed --class="Database\Seeders\HomeEase\ProfessionalSeeder"
```

### 3. Start the backend

Keep the Laravel server running in one terminal:

```bash
php artisan serve --host=0.0.0.0 --port=8000
```

The `0.0.0.0` host allows devices on the same local network to access the server using your computer's IP address.

Open another terminal and start the queue worker:

```bash
php artisan queue:work
```

The queue worker is required for Call Force AI campaign processing.

### 4. Start Call Force AI

Open a new terminal:

```bash
cd "Call Force AI"
npm install
npm run dev
```

The dashboard will be available at:

`http://localhost:5173`

### 5. Start HomeEase

Open another terminal:

```bash
cd mobile-app
npm install
npx expo start
```

You can run the app using Expo Go or an Android emulator.

For macOS and Linux, use `cp .env.example .env` instead of the Windows `copy` command.

---

## Connecting HomeEase to Laravel

For testing on a physical Android phone, the phone and computer must be connected to the same Wi-Fi network or hotspot.

Set the API URL in `mobile-app/.env`:

```env
EXPO_PUBLIC_API_URL=http://<YOUR_LOCAL_IP>:8000/api/homeease
```

For example:

```env
EXPO_PUBLIC_API_URL=http://192.168.29.213:8000/api/homeease
```

Replace the IP with your computer's current IPv4 address. On Windows, run:

```powershell
ipconfig
```

Use the IPv4 address shown for your active network adapter.

### Testing the downloaded APK

The Android app is configured to allow HTTP traffic for local testing.

To test the APK:

1. Start the Laravel server on your computer.
2. Make sure Windows Firewall allows port `8000` on your private network.
3. Connect your phone to the same network as your computer.
4. Open HomeEase and use the server URL configured in the app.

If your computer's IP address changes, use **Change Server URL** on the Login screen or **Server Connection** in Profile to update it.

The APK can be downloaded from the Expo EAS build page:

[Download HomeEase Android APK](https://expo.dev/accounts/yashraj3110s-team/projects/HomeEase/builds/7514c24a-b855-434b-8f1c-3a4f35c908d9)

Open the build page and download the APK once the build has finished.

For an Android emulator, use:

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api/homeease
```

If the environment variable is not set, the app falls back to:

```text
http://127.0.0.1:8000/api/homeease
```

**Note:** The local IP address only works when the phone can access your computer over the same network. For testing from another network, the backend needs a publicly accessible HTTPS URL.

---


## Test Accounts

### Call Force AI

The default account is created by `DatabaseSeeder` in:

`backend/database/seeders/DatabaseSeeder.php`

| Field    | Value              |
| -------- | ------------------ |
| Email    | `test@example.com` |
| Password | `password`         |

The seeder creates the user but does not assign a Spatie role.

To access routes protected by `Super Admin` or permission middleware, assign the role using Tinker:

```bash
php artisan tinker
```

```php
$role = \Spatie\Permission\Models\Role::firstOrCreate([
    'name' => 'Super Admin',
    'guard_name' => 'web'
]);

\App\Models\User::where('email', 'test@example.com')
    ->first()?->assignRole($role);
```

### HomeEase

HomeEase uses phone number authentication with a fixed development OTP.

| Field | Value           |
| ----- | --------------- |
| Phone | `+919876543210` |
| OTP   | `123456`        |

You can use another valid phone number. A customer account is created automatically when the OTP is verified for the first time.

The fixed OTP is intended for local testing only.

---

## Implementation Notes

### Separate databases and authentication

Call Force AI uses the default MySQL connection (`call_force_ai`).

HomeEase uses a separate MySQL connection (`homeease`) for its customers, bookings, addresses, professionals, and related data.

HomeEase also has its own Sanctum personal access token model. The `UseHomeEaseSanctum` middleware switches the token model and clears the Sanctum guard only for HomeEase API requests. The previous configuration is restored in a `finally` block so that Call Force AI authentication continues to use its own token model.

### Booking and professional assignment

Booking creation runs inside a database transaction.

Eligible professionals are locked using `lockForUpdate()` in ascending ID order. The system checks for overlapping bookings with the statuses `pending`, `assigned`, and `in_progress`.

A free professional with the highest rating is assigned to the booking. If the slot is no longer available, the API returns a `409 Conflict` response.

### OTP authentication

HomeEase uses a fixed OTP of `123456` for local development. The OTP is returned as `development_otp` when the application is running in the local environment.

No external SMS gateway is required for testing.

### Mobile navigation

HomeEase uses Expo Router.

The main tabs (`Home`, `Bookings`, `Offers`, and `Profile`) are placed inside the `(tabs)` route group. Service details, booking screens, addresses, and login are handled through the root stack.

---

## Features Not Included

The following items were left out of the assessment implementation:

- **HomeEase payment gateway:** HomeEase bookings are created with `payment_status = pending`.Stripe Checkout is implemented in Call Force AI but not in HomeEase. This was my first time building a mobile app with Expo, so I spent extra time learning the workflow, resolving issues through trial and error, and waiting for Android APK builds in the Expo queue. Due to the assessment deadline, I prioritised completing and testing the core booking features. HomeEase bookings currently use payment_status = pending.
- **HomeEase admin panel:** The implementation focuses on the customer booking flow.
- **Push notifications and SMS delivery:** No production SMS provider or push notification service was integrated.
- **Production OTP:** The fixed development OTP is used instead of a live OTP provider.
- **Automated mobile UI tests:** Detox or Maestro tests were not added.

Backend booking concurrency, authentication, and review flows were tested using Laravel HTTP tests. The mobile application was checked using TypeScript validation (`tsc --noEmit`) and Metro bundle exports.
