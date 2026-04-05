# Zorvyn Finance Backend

> **Finance Data Processing and Access Control Backend** — A production-grade API for managing financial records, users, roles, and dashboard analytics with ACID-compliant transactions.

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript)
![Express](https://img.shields.io/badge/Express-4.x-lightgrey?logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue?logo=postgresql)
![Prisma](https://img.shields.io/badge/Prisma-6.x-2D3748?logo=prisma)
![License](https://img.shields.io/badge/License-ISC-green)

---

## 📋 Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
- [API Documentation](#-api-documentation)
- [Access Control](#-access-control)
- [Database Schema](#-database-schema)
- [Testing](#-testing)
- [Project Structure](#-project-structure)
- [Design Decisions & Assumptions](#-design-decisions--assumptions)
- [API Endpoints](#-api-endpoints-quick-reference)

---

## ✨ Features

### Core
- **User & Role Management** — CRUD with role assignment (Admin, Analyst, Viewer)
- **Financial Records** — Full CRUD with filtering, pagination, and search
- **Dashboard Analytics** — Summary, category breakdown, monthly trends, recent activity
- **Access Control (RBAC)** — Permission-based middleware with role hierarchy
- **Input Validation** — Zod schemas with descriptive error messages
- **Error Handling** — Custom error hierarchy with consistent JSON responses

### Optional Enhancements (All Implemented)
- ✅ **JWT Authentication** — Access (15m) + Refresh (7d) token rotation
- ✅ **Pagination** — Offset-based with page metadata (`hasNextPage`, `hasPrevPage`)
- ✅ **Search** — Full-text search on records (notes) and users (email, name)
- ✅ **Soft Delete** — `deletedAt` column preserving audit trail
- ✅ **Rate Limiting** — Three tiers: global, auth (strict), write operations
- ✅ **Unit Tests** — Error classes, validation schemas, helpers, API responses
- ✅ **Integration Tests** — Auth guards, health check, 404 handling, Swagger
- ✅ **API Documentation** — Interactive Swagger UI at `/api/docs`
- ✅ **Audit Logging** — Every write operation logged with user, action, and details
- ✅ **Docker** — Docker Compose with PostgreSQL + Adminer

---

## 🏗 Architecture

The project follows a **layered, module-based architecture** with clear separation of concerns:

```
Request → Route → Middleware (Auth/RBAC/Validate) → Controller → Service → Database
                                                         ↑              ↑
                                                    AsyncHandler    Prisma ORM
                                                         ↓              ↓
                                                    ApiResponse    Transaction
```

**Key Patterns:**
- **Thin Controllers** — Only handle request/response; delegate to services
- **Fat Services** — All business logic, validation, and DB operations
- **AsyncHandler** — Wraps controllers to auto-catch async errors
- **Custom Error Hierarchy** — `AppError` → `NotFoundError`, `ValidationError`, etc.
- **Standardized Responses** — `ApiResponse.success()`, `.created()`, `.paginated()`, `.error()`

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Runtime | Node.js 20+ | JavaScript runtime |
| Language | TypeScript (strict) | Type safety |
| Framework | Express.js | HTTP server |
| ORM | Prisma 6 | Type-safe database queries |
| Database | PostgreSQL 15 | ACID-compliant storage |
| Auth | JWT (jsonwebtoken) | Stateless authentication |
| Validation | Zod | Schema validation |
| Logging | Winston | Structured logging |
| Security | Helmet, bcrypt, CORS | HTTP hardening |
| Rate Limiting | express-rate-limit | Request throttling |
| Testing | Jest + Supertest | Unit + integration tests |
| Docs | Swagger (OpenAPI 3.0) | API documentation |
| DevOps | Docker + Docker Compose | Containerization |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 20.x
- **PostgreSQL** ≥ 15 (or Docker)
- **npm** ≥ 9.x

### Option 1: Using Docker (Recommended)

```bash
# 1. Clone the repository
git clone <repository-url>
cd zorvyn

# 2. Start PostgreSQL via Docker
docker-compose up -d

# 3. Install dependencies
npm install

# 4. Copy environment file
cp .env.example .env
# Edit .env if needed (defaults work with Docker)

# 5. Generate Prisma client
npm run db:generate

# 6. Run migrations
npm run db:migrate

# 7. Seed database
npm run db:seed

# 8. Start development server
npm run dev
```

### Option 2: Local PostgreSQL

```bash
# 1. Create database
createdb zorvyn_finance

# 2. Update DATABASE_URL in .env
DATABASE_URL=postgresql://your_user:your_password@localhost:5432/zorvyn_finance

# 3. Follow steps 3–8 from Option 1
```

### After Starting

- **API:** http://localhost:3000/api/v1
- **Swagger Docs:** http://localhost:3000/api/docs
- **Health Check:** http://localhost:3000/health
- **Adminer (DB GUI):** http://localhost:8080 (if using Docker)

### Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@zorvyn.com` | `Admin@123` |
| Analyst | `analyst@zorvyn.com` | `Analyst@123` |
| Viewer | `viewer@zorvyn.com` | `Viewer@123` |

---

## 📚 API Documentation

Interactive API documentation is available at **`/api/docs`** powered by Swagger UI.

The raw OpenAPI specification is available at **`/api/docs.json`**.

### Quick Test (cURL)

```bash
# 1. Login as Admin
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@zorvyn.com","password":"Admin@123"}'

# 2. Copy the accessToken from response, then:

# Get dashboard summary
curl http://localhost:3000/api/v1/dashboard/summary \
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>"

# List records with filters
curl "http://localhost:3000/api/v1/records?type=INCOME&page=1&limit=5" \
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>"

# Create a record
curl -X POST http://localhost:3000/api/v1/records \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>" \
  -d '{"amount":10000,"type":"INCOME","categoryId":"<CATEGORY_UUID>","date":"2026-04-01","notes":"Consulting fee"}'
```

---

## 🔒 Access Control

### Role-Permission Matrix

| Action | Viewer | Analyst | Admin |
|--------|:------:|:-------:|:-----:|
| View own profile | ✅ | ✅ | ✅ |
| View records | ✅ | ✅ | ✅ |
| View recent activity | ✅ | ✅ | ✅ |
| View dashboard summary | ❌ | ✅ | ✅ |
| View category breakdown | ❌ | ✅ | ✅ |
| View monthly trends | ❌ | ✅ | ✅ |
| Create/update/delete records | ❌ | ❌ | ✅ |
| Create categories | ❌ | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |

### Implementation

- **`authenticate`** middleware — Verifies JWT, loads user with roles & permissions
- **`authorizeRoles(...roles)`** — Checks if user has at least one required role
- **`authorizePermission(resource, action)`** — Fine-grained permission check
- **`authorizeOwnerOrAdmin(param)`** — Self-access or admin override

---

## 🗄 Database Schema

### Entity Relationship Diagram

```
User ──┬── UserRole ──── Role ──── RolePermission ──── Permission
       ├── FinancialRecord ──── Category
       ├── AuditLog
       └── RefreshToken
```

### Key Design Decisions

- **UUID primary keys** — No sequential ID guessing
- **`Decimal(12,2)`** for monetary amounts — No floating-point precision issues
- **Soft deletes** (`deletedAt`) — Records and users are never hard-deleted
- **Audit logs** — Immutable trail of all write operations
- **`Serializable` isolation** for financial transactions — Highest ACID compliance
- **Indexed columns** — `email`, `status`, `type`, `date`, `categoryId` for query performance

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:int

# With coverage report
npm run test:coverage
```

### Test Coverage

| Suite | Tests | Description |
|-------|-------|-------------|
| `errors.test.ts` | 9 | Custom error classes (status codes, messages) |
| `apiResponse.test.ts` | 6 | Response helpers (success, paginated, error) |
| `helpers.test.ts` | 15 | Pagination, decimal conversion, date filters |
| `validation.test.ts` | 20+ | Zod schema validation (auth, records, users) |
| `auth.test.ts` | 7 | Auth API guards and validation |
| `user.test.ts` | 5 | User API auth enforcement |
| `record.test.ts` | 7 | Record & category API auth enforcement |
| `dashboard.test.ts` | 7 | Dashboard API + health check + 404 handler |

---

## 📁 Project Structure

```
zorvyn/
├── prisma/
│   ├── schema.prisma              # Database models & relations
│   ├── seed.ts                    # Seed data (roles, users, categories, records)
│   └── migrations/                # Auto-generated migrations
├── src/
│   ├── config/
│   │   ├── env.ts                 # Environment validation (Zod)
│   │   ├── database.ts            # Prisma singleton + connection management
│   │   ├── logger.ts              # Winston logger + Morgan stream
│   │   └── swagger.ts             # OpenAPI 3.0 specification
│   ├── modules/
│   │   ├── auth/                  # Authentication (register, login, JWT rotation)
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.routes.ts
│   │   │   ├── auth.validation.ts
│   │   │   └── auth.types.ts
│   │   ├── user/                  # User management (admin-only CRUD)
│   │   │   ├── user.controller.ts
│   │   │   ├── user.service.ts
│   │   │   ├── user.routes.ts
│   │   │   ├── user.validation.ts
│   │   │   └── user.types.ts
│   │   ├── record/                # Financial records + categories
│   │   │   ├── record.controller.ts
│   │   │   ├── record.service.ts
│   │   │   ├── record.routes.ts
│   │   │   ├── record.validation.ts
│   │   │   └── record.types.ts
│   │   └── dashboard/             # Analytics & aggregations
│   │       ├── dashboard.controller.ts
│   │       ├── dashboard.service.ts
│   │       ├── dashboard.routes.ts
│   │       └── dashboard.types.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts     # JWT verification
│   │   ├── rbac.middleware.ts     # Role & permission checks
│   │   ├── validate.middleware.ts # Zod validation
│   │   ├── rateLimiter.middleware.ts # Rate limiting
│   │   └── errorHandler.middleware.ts # Global error handler
│   ├── shared/
│   │   ├── errors/
│   │   │   └── AppError.ts       # Error class hierarchy
│   │   ├── responses/
│   │   │   └── ApiResponse.ts    # Standardized response builder
│   │   ├── utils/
│   │   │   ├── asyncHandler.ts   # Async error wrapper
│   │   │   ├── pagination.ts     # Pagination helpers
│   │   │   └── helpers.ts        # General utilities
│   │   └── types/
│   │       └── index.ts          # Global type definitions
│   ├── app.ts                    # Express configuration
│   └── server.ts                 # Entry point + graceful shutdown
├── tests/
│   ├── unit/                     # Unit tests (errors, helpers, validation)
│   ├── integration/              # API integration tests
│   └── setup.ts                  # Test environment setup
├── .env.example                  # Environment template
├── .eslintrc.json                # ESLint configuration
├── .prettierrc                   # Prettier configuration
├── docker-compose.yml            # PostgreSQL + Adminer
├── Dockerfile                    # Production container
├── jest.config.ts                # Test configuration
├── tsconfig.json                 # TypeScript configuration
├── package.json                  # Dependencies & scripts
└── README.md                     # This file
```

---

## 💡 Design Decisions & Assumptions

### Architecture
- **Module-based structure** over flat file organization — keeps related code together and scales well
- **Service layer pattern** — business logic is fully decoupled from HTTP concerns
- **AsyncHandler wrapper** — eliminates try-catch boilerplate in every controller method

### Security
- **bcrypt with 12 salt rounds** — industry-standard password hashing
- **JWT rotation** — refresh tokens are single-use; reuse triggers revocation of all tokens (detects stolen tokens)
- **Password strength enforcement** — uppercase, lowercase, number, and special character required
- **Rate limiting tiers** — auth endpoints are more strictly limited than general endpoints
- **Helmet** — sets secure HTTP headers (CSP, X-Frame-Options, etc.)

### Data Integrity
- **`Serializable` transaction isolation** — highest ACID level for financial record mutations
- **`Decimal(12,2)`** — prevents floating-point rounding errors in financial calculations
- **Soft deletes** — financial records are never permanently removed (audit compliance)
- **Audit logs** — immutable records of who did what and when
- **Check on category-type compatibility** — prevents categorizing an expense under an income-only category

### API Design
- **Versioned routes** (`/api/v1/`) — supports future breaking changes
- **Consistent response envelope** — every response has `{ success, statusCode, message, data }`
- **Pagination metadata** — includes `page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`
- **Descriptive error messages** — validation errors include field names and human-readable messages

### Assumptions
1. **Single role per user** — a user has one role at a time (simplifies RBAC; can be extended to multi-role)
2. **Admin self-protection** — admins cannot deactivate/delete/demote their own account
3. **New registrations default to VIEWER** — least-privilege principle
4. **Categories are shared/global** — not per-user; managed by admins
5. **Financial records belong to the creator** but are visible to all authenticated users
6. **Soft-deleted records are excluded** from all queries and dashboard calculations

### Tradeoffs
- **Prisma over raw SQL** — trades raw query control for type safety, auto-migrations, and developer experience. Raw SQL is used for complex aggregations (monthly trends)
- **JWT over sessions** — stateless and scalable, but requires refresh token rotation for security
- **Zod over Joi** — better TypeScript integration with inferred types from schemas

---

## 📡 API Endpoints (Quick Reference)

### Authentication — `/api/v1/auth`
| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| POST | `/register` | ❌ | — | Register new user |
| POST | `/login` | ❌ | — | Login & receive tokens |
| POST | `/refresh` | ❌ | — | Refresh access token |
| POST | `/logout` | ✅ | Any | Revoke refresh token |
| GET | `/me` | ✅ | Any | Get own profile |
| PATCH | `/me` | ✅ | Any | Update own profile |
| POST | `/change-password` | ✅ | Any | Change own password |

### Users — `/api/v1/users`
| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/` | ✅ | Admin | List users (paginated, searchable) |
| GET | `/:id` | ✅ | Admin | Get user details |
| POST | `/` | ✅ | Admin | Create user with role |
| PATCH | `/:id` | ✅ | Admin | Update user |
| PATCH | `/:id/status` | ✅ | Admin | Change user status |
| PATCH | `/:id/role` | ✅ | Admin | Change user role |
| DELETE | `/:id` | ✅ | Admin | Soft delete user |

### Financial Records — `/api/v1/records`
| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/` | ✅ | Any | List records (filtered, paginated) |
| GET | `/:id` | ✅ | Any | Get record details |
| POST | `/` | ✅ | Admin | Create record |
| PATCH | `/:id` | ✅ | Admin | Update record |
| DELETE | `/:id` | ✅ | Admin | Soft delete record |

### Categories — `/api/v1/categories`
| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/` | ✅ | Any | List categories |
| POST | `/` | ✅ | Admin | Create category |

### Dashboard — `/api/v1/dashboard`
| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/summary` | ✅ | Admin, Analyst | Income, expenses, net balance |
| GET | `/category-breakdown` | ✅ | Admin, Analyst | Category-wise totals |
| GET | `/monthly-trends` | ✅ | Admin, Analyst | Monthly income/expense trends |
| GET | `/recent-activity` | ✅ | Any | Latest financial records |

---

## 📜 Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Start production server |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate` | Run database migrations |
| `npm run db:seed` | Seed database with sample data |
| `npm run db:studio` | Open Prisma Studio (DB GUI) |
| `npm run db:reset` | Reset database and re-run migrations |
| `npm test` | Run all tests |
| `npm run test:unit` | Run unit tests only |
| `npm run test:int` | Run integration tests only |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run lint` | Check for lint errors |
| `npm run format` | Format code with Prettier |

---

## 📄 License

ISC

---

*Built with ❤️ for Zorvyn FinTech*
