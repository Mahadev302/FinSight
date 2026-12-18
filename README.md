# FinSight

FinSight is a smart bank statement analyzer built with React, Express, Node.js, and MongoDB. Users can register, upload a CSV or text-based PDF statement, review extracted transactions, and view account-scoped transaction and analytics data.

## Requirements

- Node.js `>=20.16.0 <21` or `>=22.3.0` (required by `pdf-parse`)
- npm
- MongoDB, local or hosted

## Setup

1. Install the workspace dependencies from the repository root:

   ```powershell
   npm install
   ```

2. Create `server/.env` with your local MongoDB connection string and a private, random `JWT_SECRET` of at least 32 bytes. Generate a development secret with:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Add the values to `server/.env`:

   ```dotenv
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/finsight
   JWT_SECRET=replace-with-the-generated-value
   CLIENT_ORIGIN=http://localhost:5173
   ```

   The API refuses to start if `MONGODB_URI` or a sufficiently long `JWT_SECRET` is missing.

3. Start the API and Vite development server:

   ```powershell
   npm run dev
   ```

   The API defaults to `http://localhost:5000`; the web client defaults to `http://localhost:5173`. To use another API URL, set `VITE_API_URL` in `client/.env` (for example, `http://localhost:5000/api`).

Do not commit `.env` files or use a production database for development or tests.

## Technologies

- **Frontend:** React 19, React Router, Vite, Axios
- **Backend:** Node.js, Express 5, Mongoose
- **Database:** MongoDB
- **Authentication:** bcrypt password hashing and signed JWT bearer tokens
- **Statement processing:** `csv-parser` and `pdf-parse`; description-based heuristic categories

## Features

- User registration, login, and authenticated routes
- CSV and text-based PDF parsing with a review step before saving
- Server-side transaction validation and duplicate detection
- User-scoped transaction listing, editing, and deletion API routes
- Dashboard summary metrics and recent transactions loaded from the API
- Search, category, and transaction-type filters on the transactions page

## Statement format and data flow

Uploads are limited to 5 MB, 10,000 transaction rows, and 5 MiB of extracted PDF text. CSV files should contain date, description, debit, credit, and optionally balance columns. Common aliases such as `transaction date`, `narration`, `withdrawal`, and `deposit` are accepted. Scanned/image-only PDFs are not OCR-processed.

`POST /api/statements/upload` parses the uploaded `statement` file and returns preview rows; it does not save transactions. After review, the client sends valid rows to `POST /api/transactions/bulk`. The server validates them again, assigns the authenticated user's ID, and skips repeated transactions.

## API overview

All paths below are relative to `/api`. Protected routes require `Authorization: Bearer <token>`.

| Method | Path | Purpose | Authentication |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Create an account | No |
| `POST` | `/auth/login` | Sign in and receive a JWT | No |
| `GET` | `/auth/me` | Get the current account | Yes |
| `POST` | `/statements/upload` | Parse a `statement` multipart upload | Yes |
| `GET` | `/transactions` | List/search/filter the current user's transactions | Yes |
| `POST` | `/transactions` | Create one validated transaction | Yes |
| `POST` | `/transactions/bulk` | Validate and save reviewed rows | Yes |
| `PUT` | `/transactions/:id` | Update a current-user transaction | Yes |
| `DELETE` | `/transactions/:id` | Delete a current-user transaction | Yes |
| `GET` | `/analytics/summary` | Return current-user income, expense, savings, category, and monthly totals | Yes |
| `GET` | `/health` | Check API process health | No |

## Tests and production build

Run the backend tests and frontend production build from the repository root:

```powershell
npm test
npm run build
```

The backend tests include mocked Mongoose operations and HTTP error cases. They do not prove that writes work against a live MongoDB instance; verify database integration only against a dedicated test database.

## Known limitations

- PDFs must contain extractable text; there is no OCR for scanned statements.
- Statement uploads are parsed in memory and are not stored as statement records. Transactions have a `statementId` field, but no `Statement` model or upload-to-transaction association is currently implemented.
- Categories are assigned by simple description keyword rules and may need correction.
- The dashboard's monthly chart area is still a placeholder; summary figures and recent transactions are API-backed.
- The transactions page currently lists and filters data but does not expose edit/delete controls, although the protected API endpoints exist.
- Analytics, reports, and settings routes are placeholder pages.
- Authentication tokens are stored in browser local storage; registration responses distinguish existing emails, and login is not rate-limited. Production deployments should review token storage, account-enumeration exposure, and login throttling.
