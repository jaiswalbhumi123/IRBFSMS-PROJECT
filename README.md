# Benefit Business Solutions — BPM Platform

An integrated Business Process Management (BPM) web platform for managing **Recruitment**, **Business & CRM**, **Financial Services (Loans & Credit Cards)**, **IT & Operations**, **Attendance / Work From Home (WFH)** tracking, and a **Customer Self-Service Portal**.

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router v7, Axios, Recharts, React Toastify, Bootstrap
- **Backend:** Node.js, Express 4, MySQL (`mysql2`), JWT (`jsonwebtoken`), Multer, Helmet, Express Rate Limit, Express Validator
- **Real-time Updates:** Server-Sent Events (SSE) (`/api/v1/employee/live-stream`) + polling fallback

---

## Project Structure

```text
bpm-project/
├── package.json                     # Root workspace convenience scripts
├── .gitignore                       # Root Git ignore rules (.env, node_modules, uploads, dist)
├── README.md
│
├── backend/
│   ├── package.json
│   ├── .env.example                 # Template for backend environment variables
│   ├── scripts/                     # Standalone DB inspection & password hash utilities
│   │   ├── check_data.js
│   │   └── hash.js
│   ├── uploads/                     # Uploaded resumes, KYC docs & agreements (.gitkeep tracked)
│   └── src/
│       ├── app.js                   # Express app setup, CORS, Helmet, /api/v1 & /api mounts, error middleware
│       ├── server.js                # Entry point & graceful error startup
│       ├── config/
│       │   ├── env.js               # Centralized validated environment configuration
│       │   ├── db.js                # MySQL connection pool
│       │   └── setup_db.js          # Schema initialization script
│       ├── controllers/             # Domain request handlers (auth, admin, employee, crm, financial, etc.)
│       ├── middleware/
│       │   ├── authmiddleware.js    # Staff & Admin JWT verification + active session enforcement
│       │   ├── errorMiddleware.js   # AppError, 404 notFoundHandler, centralized errorHandler
│       │   ├── uploadmiddleware.js  # Multer storage + shared handleSingle() error wrapper
│       │   └── validationMiddleware.js
│       ├── routes/
│       │   ├── index.js             # Central API router (/health + domain routers)
│       │   └── *routes.js           # Modular resource routers
│       └── utils/
│           ├── asyncHandler.js      # Async controller error forwarder
│           └── realtime.js          # SSE client registry & event broadcaster
│
└── frontend/
    ├── package.json
    ├── .env.example                 # Template for frontend environment variables (VITE_API_URL)
    └── src/
        ├── main.jsx                 # App mount wrapped in ErrorBoundary & AuthProvider
        ├── App.jsx                  # Route definitions for Staff, Admin & Customer Portal
        ├── context/
        │   └── AuthContext.jsx      # Tab-isolated Staff auth (sessionStorage) & Customer auth (localStorage)
        ├── hooks/
        │   └── useEmployeeDashboard.js  # Shared dashboard data polling, work logs & task status updates
        ├── services/
        │   ├── api.js               # Axios instance, request token/session interceptors, 401 handler
        │   ├── authService.js
        │   ├── adminService.js
        │   ├── employeeService.js
        │   ├── crmService.js
        │   ├── financialService.js
        │   ├── recruitmentService.js
        │   └── customerService.js
        ├── components/              # Reusable UI components
        │   ├── ErrorBoundary.jsx
        │   ├── EmployeeHeader.jsx
        │   ├── WfhBanner.jsx
        │   ├── DailyReportModal.jsx
        │   ├── EmployeeTasksSection.jsx
        │   ├── EmployeeWorkLogSection.jsx
        │   └── PaginationControls.jsx
        ├── routes/
        │   ├── ProtectedRoute.jsx
        │   └── CustomerProtectedRoute.jsx
        ├── pages/
        │   ├── auth/Login.jsx
        │   ├── admin/
        │   ├── employee/
        │   └── public/
        ├── styles/
        └── utils/
            └── formatters.js        # Date, time, duration, INR currency, upload URL & CSV export helpers
```

---

## Setup & Environment Variables

### 1. Backend Configuration

Copy the template and configure your local MySQL credentials:

```bash
cd backend
cp .env.example .env
npm install
```

Required variables in `backend/.env`:
- `PORT` (default: `5000`)
- `NODE_ENV` (`development` or `production`)
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`, `JWT_EXPIRES_IN`
- `CLIENT_URL` (comma-separated frontend URLs allowed by CORS)

### 2. Frontend Configuration

```bash
cd frontend
cp .env.example .env
npm install
```

Variable in `frontend/.env`:
- `VITE_API_URL` (default: `http://localhost:5000/api`)

---

## Running the Project

From the workspace root:

```bash
# Run backend in development mode (nodemon on port 5000)
npm run dev:backend

# Run frontend in development mode (Vite on port 5173)
npm run dev:frontend

# Production backend start
npm run start:backend

# Build frontend production bundle
npm run build:frontend

# Inspect MySQL database counts
npm run check:db
```

---

## Scalable API Versioning & Core Endpoints

All backend endpoints are exposed under **`/api/v1/...`** alongside a backward-compatible **`/api/...`** alias.

- **Health Check:** `GET /api/v1/health` (verifies server uptime and MySQL connectivity)
- **Auth:** `/api/v1/auth` (staff login, logout, profile, password change)
- **Admin:** `/api/v1/admin` (KPIs, employee CRUD, live monitor, WFH approvals, daily reports, announcements, audit logs)
- **Employee:** `/api/v1/employee` (dashboard data, breaks, work log, WFH application & live status, daily reports, SSE live stream)
- **Tasks:** `/api/v1/tasks`
- **Recruitment:** `/api/v1/jobs`, `/api/v1/candidates`, `/api/v1/interviews`
- **CRM & Business:** `/api/v1/leads`, `/api/v1/clients`, `/api/v1/documents`
- **Financial Services:** `/api/v1/financial` (loans, credit cards, KYC documents, customer history)
- **Customer Self-Service Portal:** `/api/v1/customer` (registration, login, public applications, tracking, KYC uploads)

---

## Session & Security Architecture

- **Multi-Tab Staff Session Isolation:** Staff JWTs (`token`, `user`, `sessionId`) are stored in `sessionStorage` so multiple employees or an admin and employee can work simultaneously in separate browser tabs without overwriting each other's credentials or active work session (`x-session-id` header).
- **Customer Portal Isolation:** Public customers use `localStorage` (`customerToken`, `customerUser`) attached exclusively to `/customer/*` API routes.
- **Security Controls:** `helmet`, origin-checked CORS, strict upload MIME/extension filtering via `multer`, centralized Express error handler (`errorMiddleware.js`), and targeted `express-rate-limit` protections.
