# EduVista College Management System (CMS)

Full-stack, database-driven College Management System with an integrated Python OpenCV + AI OMR Scanning & Multi-Set Answer Key Evaluation microservice.

## Architecture

- **`/client`** — React 18 + Vite + TypeScript + Tailwind CSS + TanStack Query/Table + Recharts + Zustand
- **`/server`** — Node.js + Express + TypeScript + Prisma ORM + PostgreSQL + JWT + RBAC
- **`/omr-engine`** — Python 3.12 + FastAPI + OpenCV + NumPy + PyMuPDF (`fitz`) + Windows WIA Scanner Bridge
- **`/scripts`** — PowerShell setup and multi-service startup scripts

## Quick Start

### 1. First-Time Setup
```powershell
.\scripts\setup.ps1
```

### 2. Configure Database & Seed
Update `server\.env` with your PostgreSQL `DATABASE_URL`, then run:
```powershell
npm run db:push
npm run db:seed
```

### 3. Run All Services
```powershell
.\scripts\start-all.ps1
```
Or run individually:
```powershell
npm run dev:server   # http://localhost:5000
npm run dev:client   # http://localhost:5173
npm run dev:omr      # http://localhost:8000
```

## Demo Credentials
- **Admin:** `admin@edupulse.edu` / `Admin@123`
- **Finance:** `finance@edupulse.edu` / `Finance@123`
- **Faculty:** `faculty@edupulse.edu` / `Faculty@123`
- **Student:** `student@edupulse.edu` / `Student@123`
