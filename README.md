# Finance Data Processing and Access Control Backend

Backend assignment submission for the Zorvyn Backend Developer Intern role.

## Overview
This backend powers a finance dashboard with:
- user and role management
- financial records CRUD + filtering
- dashboard aggregations
- strict RBAC enforcement
- validation and centralized error handling

## Tech Stack
- Runtime: Node.js + TypeScript
- Framework: Express
- Database: PostgreSQL + Prisma ORM
- Auth/Security: JWT, bcrypt, Helmet, CORS, express-rate-limit
- Validation: Zod
- API Docs: OpenAPI (Swagger UI)

## Architecture
- `src/modules/auth`: registration/login
- `src/modules/users`: admin-only user management
- `src/modules/records`: financial records CRUD/filtering/pagination
- `src/modules/dashboard`: summary/analytics endpoint
- `src/middlewares`: auth, RBAC authorization, request validation, global error handling
- `src/db`: Prisma client

## Setup
### Prerequisites
- Node.js v20+
- Docker + Docker Compose

### Environment
Use `.env`:
```env
PORT=3000
DATABASE_URL="postgresql://postgres:password@localhost:5432/zorvyn_finance?schema=public"
JWT_SECRET="super-secret-jwt-key-change-in-production"
```

### Install and Run
```bash
docker compose up -d
npm install
npx prisma generate
npx prisma db push
npm run dev
```

### Scripts
- `npm run dev`: run with nodemon + ts-node
- `npm run build`: compile TypeScript to `dist`
- `npm run start`: run compiled build
- `npm run typecheck`: TypeScript check only
- `npm run lint`: lint source files
- `npm test`: runs typecheck as a submission-safe CI check

## RBAC Model
Roles:
- `VIEWER`: dashboard summary only
- `ANALYST`: dashboard + read records
- `ADMIN`: full records + user/role/status management

Bootstrap behavior:
- The first registered user is automatically assigned `ADMIN` so a fresh database is operable.
- All later registrations default to `VIEWER`.

## API Endpoints
Base URL: `http://localhost:3000/api`

Auth:
- `POST /auth/register`
- `POST /auth/login`

Users (ADMIN only):
- `GET /users`
- `PATCH /users/:id/role`
- `PATCH /users/:id/status`

Records:
- `POST /records` (ADMIN)
- `GET /records` (ADMIN, ANALYST) with filters: `type`, `category`, `startDate`, `endDate`, `page`, `limit`
- `GET /records/:id` (ADMIN, ANALYST)
- `PUT /records/:id` (ADMIN)
- `DELETE /records/:id` (ADMIN)

Dashboard:
- `GET /dashboard/summary` (VIEWER, ANALYST, ADMIN)

Other:
- `GET /health`
- `GET /docs` (Swagger UI)

## Assignment Coverage
- User and role management: implemented
- Financial records management: implemented
- Dashboard summary APIs: implemented (`totalIncome`, `totalExpenses`, `netBalance`, `categoryTotals`, `recentActivity`, `monthlyTrends`)
- Access control logic: middleware-based RBAC implemented
- Validation and error handling: Zod + standardized JSON error responses implemented
- Data persistence: PostgreSQL via Prisma implemented

Optional enhancements included:
- JWT authentication
- Pagination on records list
- API documentation
- Rate limiting

## Assumptions and Tradeoffs
- `RecordType` enum values are uppercase (`INCOME`, `EXPENSE`).
- No refresh-token flow; assignment scope uses access-token auth only.
- Role changes are admin-managed through dedicated endpoints.
- Test command currently validates compile-time safety; full integration tests can be added as a next step.
