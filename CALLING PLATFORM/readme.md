# Call Force AI – Super Admin Panel

A full-stack application for managing organizations, AI voice agents, credit packages, payments, call transactions, and outbound calling campaigns.

## 1. Technology Stack

**Backend**

- PHP 8.4
- Laravel 11+
- MySQL
- Laravel Sanctum
- Spatie Laravel Permission
- Laravel Queue
- Stripe
- Laravel Excel

**Frontend**

- React
- TypeScript
- Vite
- React Router
- Axios
- Recharts

## 2. Prerequisites

Install the following:

| Software   | Version                             |
| ---------- | ----------------------------------- |
| PHP        | 8.4                                 |
| Composer   | Latest stable                       |
| MySQL      | 8.0+                                |
| Node.js    | LTS                                 |
| npm        | Included with Node.js               |
| Git        | Latest stable                       |
| Stripe CLI | Optional, for local webhook testing |

## 3. Clone the Project

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd call-force-ai
```

## 4. Backend Setup

Open a terminal in the project root:

```bash
cd backend
```

Install PHP dependencies:

```bash
composer install
```

Create the environment file:

**Windows:**

```bash
copy .env.example .env
```

**macOS/Linux:**

```bash
cp .env.example .env
```

Generate the application key:

```bash
php artisan key:generate
```

## 5. Database Configuration

Create the MySQL database:

```sql
CREATE DATABASE call_force_ai
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

Configure `backend/.env`:

```env
APP_NAME="Call Force AI"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=call_force_ai
DB_USERNAME=root
DB_PASSWORD=

QUEUE_CONNECTION=database
```

Replace the database username and password with your local MySQL credentials.

## 6. Configure Stripe

Add your Stripe test credentials to `backend/.env` using the variable names configured in the application:

```env
STRIPE_KEY=your_stripe_test_publishable_key
STRIPE_SECRET=your_stripe_test_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_signing_secret
```

Never commit real credentials or `.env` files to GitHub.

## 7. Run Database Migrations

From the `backend` directory:

```bash
php artisan optimize:clear
php artisan migrate
```

This creates all application tables, including organizations, AI agents, wallets, packages, transactions, campaigns, campaign contacts, and supporting authentication and permission tables.

## 8. Seed the Database

Run the registered seeders:

```bash
php artisan db:seed
```

Or run migrations and seeders together on a fresh database:

```bash
php artisan migrate:fresh --seed
```

**Warning:** `migrate:fresh` drops all existing tables and data. Use it only when resetting a development database.

The assessment seed data should include:

| Data              | Minimum |
| ----------------- | ------: |
| Organizations     |      50 |
| AI Agents         |     200 |
| Call Transactions |  20,000 |
| Campaigns         |   A few |

### Verify seeded data

Open Laravel Tinker:

```bash
php artisan tinker
```

Run these queries individually:

```php
DB::table('organizations')->count();
```

```php
DB::table('ai_agents')->count();
```

```php
DB::table('call_transactions')->count();
```

```php
DB::table('campaigns')->count();
```

```php
DB::table('campaign_contacts')->count();
```

Exit Tinker:

```php
exit
```

Check that the transaction count is at least 20,000. Do not rerun the transaction seeder blindly if the required records already exist.

## 9. Storage and Cache Setup

Create the public storage link:

```bash
php artisan storage:link
```

Clear application caches:

```bash
php artisan optimize:clear
```

## 10. Start the Laravel Backend

Open Terminal 1 inside `backend`:

```bash
php artisan serve
```

Backend URL:

`http://127.0.0.1:8000`

## 11. Start the Queue Worker

Open Terminal 2 inside `backend`:

```bash
php artisan queue:work
```

The queue worker processes background campaign jobs.

Keep this terminal running while testing campaign execution.

For development, if you need to restart the worker after code changes:

```bash
php artisan queue:restart
```

Then start the worker again:

```bash
php artisan queue:work
```

## 12. Frontend Setup

Open Terminal 3 from the project root:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create the frontend environment file:

**Windows:**

```bash
copy .env.example .env
```

**macOS/Linux:**

```bash
cp .env.example .env
```

Configure the API URL using the variable expected by the frontend API service:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

Start the React development server:

```bash
npm run dev
```

Open the URL displayed by Vite, usually:

`http://localhost:5173`

## 13. Stripe Webhook Testing

Start the Laravel backend and install/authenticate Stripe CLI.

Forward Stripe events to the actual webhook route registered in Laravel:

```bash
stripe listen --forward-to http://127.0.0.1:8000/YOUR_STRIPE_WEBHOOK_ROUTE
```

Copy the webhook signing secret printed by Stripe CLI into `STRIPE_WEBHOOK_SECRET` in `backend/.env`.

Clear configuration cache:

```bash
php artisan config:clear
```

Test a payment using Stripe test mode and verify that:

- The payment is verified.
- The wallet receives the correct credits.
- Repeated webhook delivery does not credit the wallet twice.

Use `php artisan route:list --path=api` to identify the actual webhook route if needed.

## 14. Run Tests

From `backend`:

```bash
php artisan test
```

## 15. Build the Frontend

From `frontend`:

```bash
npm run build
```

## 16. Useful Laravel Commands

Run migrations:

```bash
php artisan migrate
```

Run seeders:

```bash
php artisan db:seed
```

Reset database and seed:

```bash
php artisan migrate:fresh --seed
```

List API routes:

```bash
php artisan route:list --path=api
```

Clear all optimization caches:

```bash
php artisan optimize:clear
```

View Laravel logs:

```bash
type backend\storage\logs\laravel.log
```

For macOS/Linux:

```bash
tail -f backend/storage/logs/laravel.log
```

## 17. Demo Login Credentials

Replace the placeholders below with the actual credentials generated by the user seeder.

| Role        | Email                 | Password                 |
| ----------- | --------------------- | ------------------------ |
| Super Admin | ADD_SUPER_ADMIN_EMAIL | ADD_SUPER_ADMIN_PASSWORD |
| Finance     | ADD_FINANCE_EMAIL     | ADD_FINANCE_PASSWORD     |
| Support     | ADD_SUPPORT_EMAIL     | ADD_SUPPORT_PASSWORD     |

The application provides role-based access for Super Admin, Finance, and Support users.

## 18. Main Features

- Role-based authentication and authorization.
- Dashboard metrics and revenue-versus-cost charts.
- Organization CRUD, filtering, bulk actions, and CSV export.
- AI agent management.
- Credit package management.
- Stripe Checkout integration.
- Wallet crediting with webhook idempotency.
- Call transaction ledger and financial reporting.
- Outbound campaign creation and contact import.
- E.164 phone number validation and duplicate detection.
- Queue-based fake dialer processing.
- Campaign pause, resume, and stop controls.
- Campaign progress tracking and report export.
- Seeded assessment data and database performance indexes.

## 19. Responsive UI Verification

Verify the following before submission:

- Sidebar navigation on mobile and tablet.
- Dashboard cards and charts.
- Responsive tables.
- Search and filter controls.
- Forms and modals.
- Campaign details and progress.
- No unintended horizontal overflow.

## 20. Troubleshooting

**Could not open input file: artisan**

Make sure the terminal is inside the Laravel backend directory:

```bash
cd backend
php artisan
```

**Database connection error**

- Confirm MySQL is running.
- Verify database credentials in `.env`.
- Confirm the database exists.
- Run:

```bash
php artisan config:clear
```

**Campaign jobs are not processing**

Start the queue worker:

```bash
php artisan queue:work
```

Verify that `.env` contains:

```env
QUEUE_CONNECTION=database
```

**API requests are failing**

- Check that Laravel is running.
- Verify the frontend API URL.
- Check CORS configuration.
- Verify Sanctum authentication.
- Inspect API routes:

```bash
php artisan route:list --path=api
```

**Stripe webhook errors**

- Verify Stripe test credentials.
- Check the webhook route.
- Verify the signing secret.
- Check `storage/logs/laravel.log`.

## 21. Project Information

**Project:** Call Force AI – Super Admin Panel

**Developer:** Yashraj Singh Rathore

**GitHub Repository:** YOUR_GITHUB_REPOSITORY_URL

**Assessment:** Full-Stack Developer
