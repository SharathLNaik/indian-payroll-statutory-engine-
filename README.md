# NexGen Enterprise Payroll Suite — Indian Payroll Statutory Engine & Role-Based Control Center

An end-to-end Indian **Payroll Processing, Statutory Compliance, HR Operations & Employee Self-Service (ESS)** platform built on a **Three-Layer Architecture**:

- **Layer 1 (Input):** Excel/CSV salary register ingestion, smart column mapping, multi-entity setup, and biometric punch logs
- **Layer 2 (Validated Engine):** Arithmetic cross-checks, **Labour Code 2026 (50% Basic Wage Rule)** validation, and discrepancy auto-fix
- **Layer 3 (Outputs & Filings):** Payslips, Corporate Bank NEFT CSV batches, **EPFO PF ECR**, **ESIC**, **State Professional Tax (PT)**, **Income Tax TDS (Sec 192 / Form 24Q / Form 16)**, and complete ZIP exports

---

## Table of Contents

1. [Role-Based Portals & Strict Module Isolation](#role-based-portals--strict-module-isolation)
2. [Core Features & Statutory Engines](#core-features--statutory-engines)
3. [Tech Stack](#tech-stack)
4. [Quick Start (Run Locally)](#quick-start-run-locally)
5. [Available Scripts & Tests](#available-scripts--tests)
6. [Demo Accounts & Personas](#demo-accounts--personas)
7. [Backend REST API Overview](#backend-rest-api-overview)
8. [Project Structure & Documentation Guides](#project-structure--documentation-guides)

---

## Role-Based Portals & Strict Module Isolation

Every role logs into its own isolated dashboard and navigation module (`src/utils/rolePermissions.ts`) with role-specific UI themes, Light & Dark modes, and strict cross-module boundaries:

| Portal / Role | Dedicated Workspace | Accent Theme | Core Modules & Capabilities |
| :--- | :--- | :--- | :--- |
| **Employee (ESS)** | `EmployeePortalView.tsx` | Blue / Teal | Self-service profile, monthly salary & CTC statement, payslips (Corporate / Modern / Statutory print views), attendance & regularization requests, leave applications, PF/ESI passbooks, Ask HR AI assistant. Locked strictly to the logged-in employee's own record. |
| **HR Operations** | `HRDashboardView.tsx` | Indigo | Employee Directory, New Joinee Master & onboarding KYC, 9-Box HR Matrix, Recruitment & ATS pipeline, Front-End/Back-End Biometric Rosters, GeoTag Geofence Map, Time Management & Leave Approvals. |
| **Payroll Specialist** | `PayrollDashboardView.tsx` | Emerald | 9-Step Processing Wizard, Excel/CSV Register Upload & Column Mapping, Arithmetic & 50% Wage Code Validation, Discrepancy Action Center (1-Click Auto-Fix), Addon Components (+/-), CTC Structure Master, Monthly Archive, Bank NEFT Batch CSV & ZIP export. |
| **Finance Controller** | `FinanceDashboardView.tsx` | Purple | Treasury Disbursement Readiness gauge, EPFO PF ECR, ESIC Form returns, State Professional Tax slabs, Section 192 TDS filings, Department Cost analysis, Reconciliation, Statutory Compliance Timeline & Forecast. |
| **Executive Management** | `ManagementDashboardView.tsx` | Amber | 6-module Executive BI (`ManagementBIModule`: Executive Overview, Payroll Cost, Headcount, Salary, Attendance, Attrition), Net Payroll & Statutory Sign-off Approvals, Department Compensation table, Boardroom Dossier modal. |
| **System Administrator** | `DashboardView.tsx` | Cyan | Full Control Console across all HR, Payroll, Finance, Statutory & BI modules, Access Control & RBAC (`AdminAccessControlView`), Multi-Entity Company Configuration & Registration, Experience Switcher, and Admin Employee Preview. |

> Support roles (`STATUTORY`, `AUDITOR`) are also supported with read/filing access scoped to statutory & validation views.

---

## Core Features & Statutory Engines

- **EPFO Provident Fund (`src/utils/pfEngine.ts`):** Employee/Employer EPF & EPS split calculations, configurable statutory wage ceiling (`₹25,000` Labour Code mode or `₹15,000`), missing UAN detection, and ECR output generation.
- **ESIC Compliance (`src/utils/esiEngine.ts`):** Eligibility ceiling validation, employee/employer contribution calculations, and state-wise summary exports.
- **State Professional Tax (`src/utils/ptEngine.ts`):** Multi-state salary slab evaluation (including February differential rules).
- **Income Tax / Section 192 TDS (`src/services/tdsCalculationService.ts`, `src/utils/tdsEngine.ts`):** FY 2026–27 New Regime vs Old Regime calculation, standard deduction, Section 87A rebate, surcharge, 4% Health & Education Cess, Form 16 Part B & Form 24Q exports, and PAN Section 206AA checks.
- **Labour Code 2026 — 50% Basic Wage Rule (`src/utils/validator.ts`, `src/services/serverPayrollEngine.ts`):** Automatically flags employees whose Basic Wage falls below 50% of Gross Remuneration under Code on Wages Sec 2(y), supporting `STRICT_AUTO_DEEM` and `ADVISORY` modes.
- **Attendance, Shift Rosters & GeoTag Biometrics (`src/utils/rosterBiometricEngine.ts`, `src/utils/geoTagService.ts`):**
  - *Front-End Operations:* Fixed shift timing with 15-minute grace tolerance tracking.
  - *Back-End Operations:* Flexible window tracking (`48h` Mon–Fri target for Saturday Week-Off qualification).
  - *GeoTag Radar (D3.js):* Haversine distance validation against corporate branches.
- **Multi-Entity Payroll Hub:** Ships with starter entities (`NexGen Technologies India Pvt Ltd`, `NexGen Digital Solutions Pvt Ltd`, `SKL Infotech`) plus runtime company registration and entity filtering.

---

## Tech Stack

- **Frontend:** React 19, TypeScript (`~5.8`), Vite 6, Tailwind CSS v4, Lucide React, D3.js (`d3` v7), Recharts, Motion
- **Backend & Server:** Express 4 (`server.ts`), TypeScript execution via `tsx`
- **Database:** Built-in Node.js SQLite (`node:sqlite` `DatabaseSync` in WAL mode with foreign keys — stored locally at `data/payroll.db`)
- **Exports & AI Integrations:** `xlsx` (Excel parser/templates), `jspdf` (Payslips & PDF documentation), `jszip` (Master ZIP package), `@google/genai` (Ask HR AI chatbot)

---

## Quick Start (Run Locally)

### Prerequisites
- **Node.js v22.5+** (project verified on **Node `v24.12.0` / npm `11.6.2`** — Node's built-in `node:sqlite` module is required)

### Installation & Startup

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/SharathLNaik/indian-payroll-statutory-engine-.git
   cd indian-payroll-statutory-engine-
   npm install
   ```

2. **Configure environment variables (optional, needed for Ask HR Gemini AI):**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set your keys:
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   APP_URL="http://localhost:3000"
   ```

3. **Start the full-stack development server (Express API + Vite HMR):**
   ```bash
   npm run dev
   ```
   Open **http://localhost:3000** in your browser.

---

## Available Scripts & Tests

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Express + Vite dev server via `tsx server.ts` on port `3000` |
| `npm run build` | Builds frontend (`dist/`) via Vite and bundles backend (`dist/server.cjs`) via `esbuild` |
| `npm start` | Runs the production server bundle (`node dist/server.cjs`) |
| `npm run preview` | Previews the built Vite client |
| `npm run lint` | Runs TypeScript compiler check (`tsc --noEmit`) |
| `npx tsx src/tests/runTests.ts` | Executes Section 192 Monthly TDS & Backend Service unit test suites |
| `npx tsx src/tests/comprehensiveRealPayrollTest.ts` | Executes end-to-end payroll validation verification |

---

## Demo Accounts & Personas

### Portal UI Login (`LoginPortalView.tsx`)
Select a **Workspace / Role** on the login screen (or open **Quick Test-Drive Personas**):

| Portal Role | Identifier / Email | Default Notes |
| :--- | :--- | :--- |
| **Employee (ESS)** | `EMP1001` (`Aarav Sharma`), `EMP1002` (`Priya Sundaram`), `SKL101` (`Sharath K L`) | Select any employee from the candidate dropdown or type Employee Code / Name |
| **HR Operations** | `priyanka.s@company.com` or `sneha.iyer@company.com` | Opens HR Operations workspace |
| **Payroll Specialist** | `priya.nair@company.com` (alias: `payroll@company.com`) | Opens Payroll Control workspace |
| **Finance Controller** | `siddharth.m@company.com` | Opens Treasury & Statutory workspace |
| **Management BI** | `rajeshwari.iyer@company.com` (alias: `director@company.com`) | Opens Executive BI & Sign-off workspace |
| **Administrator** | `admin@company.com` | Opens full Control Console across all portals |

### Backend Auth Database Accounts (`src/services/authService.ts`)
On first startup, `data/payroll.db` seeds PBKDF2-HMAC-SHA512 salted users for `/api/auth/login`:
- `admin@company.com` (`ADMIN`)
- `director@company.com` (`MANAGEMENT_VIEW`)
- `payroll@company.com` (`PAYROLL_EXEC`)
- `attendance@company.com` (`ATTENDANCE_HR`)
- `auditor@company.com` (`AUDITOR`)

*(See `seedDefaultUsers()` in `src/services/authService.ts` for initial seeded passwords — intended strictly for local development/demo use.)*

---

## Backend REST API Overview

Exposed by `server.ts` on port `3000`:

- **Health & Auth:**
  - `GET /api/health`
  - `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/auth/users`
- **Payroll Engine & Cycles:**
  - `POST /api/payroll/calculate-employee`
  - `POST /api/payroll/process-cycle`
  - `GET /api/payroll/cycles`, `GET /api/payroll/cycles/:id/records`, `POST /api/payroll/cycles/:id/freeze`
- **Statutory Rules & Section 192 TDS:**
  - `GET /api/statutory/rules`, `PUT /api/statutory/rules`
  - `GET /api/tds/config`, `PUT /api/tds/config`, `POST /api/tds/calculate`, `POST /api/tds/run-tests`
- **Audit Logs, GeoTag & AI HR Assistant:**
  - `GET /api/audit-logs`, `GET /api/audit-logs/verify-chain`
  - `GET /api/geotag/punches`, `POST /api/geotag/punches`
  - `POST /api/ai/ask-hr`

---

## Project Structure & Documentation Guides

```text
.
├── server.ts                          # Express API server + Vite SSR/SPA middleware
├── src/
│   ├── App.tsx                        # Main application shell, role routing & toast orchestration
│   ├── components/
│   │   ├── workspaces/                # Dedicated HR, Payroll & Finance dashboard views
│   │   ├── managementBI/              # Executive BI analytics suite (6 sub-modules)
│   │   ├── companyHub/                # Internal announcements & celebration hub
│   │   ├── tds/                       # Section 192 TDS estimator, Form 24Q & test runner
│   │   ├── EmployeePortalView.tsx     # Isolated Employee Self-Service (ESS) portal
│   │   ├── DashboardView.tsx          # Administrator Control Console overview
│   │   ├── ManagementDashboardView.tsx# Management dashboard & sign-off workflows
│   │   ├── LoginPortalView.tsx        # Role-aware universal sign-in screen
│   │   ├── Header.tsx / AppSidebar.tsx# Role-accented dual navigation shell
│   │   └── ...                        # Payroll, PF, ESI, PT, Validation, Roster, Archive views
│   ├── services/                      # Server payroll engine, auth service & TDS calculator
│   ├── utils/                         # Role RBAC, statutory engines, Excel/PDF/ZIP exporters
│   ├── db/                            # SQLite schema & migrations (`node:sqlite`)
│   ├── data/                          # Realistic starter registers, RBAC presets & dictionary
│   └── tests/                         # TDS & payroll validation verification scripts
├── PAYROLL_MASTER_ALL_MODULES_USER_GUIDE.pdf
├── PAYROLL_MASTER_SYSTEM_DOCUMENTATION.pdf
├── PAYROLL_SYSTEM_USER_GUIDE.pdf
└── TDS_FORMULA_README.md
```
