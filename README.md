# Student API — Secure RESTful Backend with React Integration

**Program:** Design and Implement a Backend Service / RESTful API Using AI-Powered Development Tools  
**Course:** BASDLI507 — AI Assisted Software Development Lab

A complete full-stack Student Management System combining a security-hardened **Express + MongoDB (Mongoose)** REST API with a **React + Vite** academic dashboard.

---

## 1. Architecture & MVC Request Flow

The backend follows a clean **Model–View–Controller (MVC)** separation (with Express routes, validation middleware, controllers, services, and Mongoose models):

```text
React Client (Vite :5173)
        │  Fetch API (JSON + Bearer Access Token + HttpOnly Refresh Cookie)
        ▼
Express App (server/app.js :3001)
  ├── Security Layers: Helmet, CORS Allowlist, Rate Limiter (/api/auth), Cookie Parser
  ├── Routes (server/routes/*)
  ├── Middleware (authMiddleware, validateRequest, verifyCookieCsrf)
  ├── Controllers (server/controllers/*) ──► Services (tokenService.js)
  ├── Models (server/models/Student.js, User.js, Contact.js)
  └── Centralized 404 & Error Handler (server/middleware/errorMiddleware.js)
        │
        ▼
MongoDB (Mongoose ODM)
```

### Project Directory Layout

```text
student-api/
├── server/
│   ├── app.js                     # Express app factory (middleware, routes, error handling)
│   ├── server.js                  # Entry point: loads dotenv, connects MongoDB, starts HTTP server
│   ├── package.json
│   ├── .env.example
│   ├── config/db.js               # Mongoose connection & status helpers
│   ├── models/
│   │   ├── Student.js             # Student schema, email normalization, averageMarks virtual
│   │   ├── User.js                # Auth user schema with hashed password & refresh token records
│   │   └── Contact.js             # Contact inquiry schema
│   ├── controllers/
│   │   ├── studentController.js   # CRUD, stats, aggregation search/sort/pagination
│   │   ├── authController.js      # Register, login, refresh rotation, logout, /me
│   │   └── contactController.js   # Contact persistence
│   ├── routes/
│   │   ├── studentRoutes.js
│   │   ├── authRoutes.js
│   │   └── contactRoutes.js
│   ├── middleware/
│   │   ├── authMiddleware.js      # Bearer JWT verification
│   │   ├── validateRequest.js     # express-validator error formatter
│   │   └── errorMiddleware.js     # Centralized 404 + safe error mapping (no stack leaks)
│   ├── validators/
│   │   ├── studentValidators.js
│   │   └── authValidators.js
│   ├── services/
│   │   └── tokenService.js        # Access/Refresh JWT issuance, SHA-256 hashing, rotation & reuse detection
│   ├── scripts/
│   │   └── seed.js                # Sample students + optional env-configured dev admin
│   └── tests/
│       ├── testHelper.js
│       ├── students.test.js
│       └── auth.test.js
├── client/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── context/AuthContext.jsx
│       ├── services/
│       │   ├── apiClient.js       # Fetch wrapper, in-memory token, single-flight refresh & retry
│       │   ├── authService.js
│       │   ├── studentService.js
│       │   └── contactService.js
│       ├── components/
│       │   ├── Navbar.jsx
│       │   ├── ProtectedRoute.jsx
│       │   ├── SearchBar.jsx
│       │   ├── StudentForm.jsx
│       │   ├── StudentTable.jsx
│       │   ├── Pagination.jsx
│       │   └── Toast.jsx
│       ├── pages/
│       │   ├── Dashboard.jsx
│       │   ├── Students.jsx
│       │   ├── AddStudentPage.jsx
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   └── Contact.jsx
│       └── styles/
│           ├── global.css
│           ├── dashboard.css
│           └── components.css
├── postman/
│   └── Student-API.postman_collection.json
└── package.json
```

---

## 2. REST Methods & HTTP Status Codes

| Status Code | Meaning | When Used |
|---|---|---|
| `200 OK` | Request succeeded | `GET /health`, `GET /api/students`, `GET /api/students/:id`, `PUT`, `PATCH`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout` |
| `201 Created` | Resource created | `POST /api/students`, `POST /api/auth/register`, `POST /api/contact` |
| `204 No Content` | Deleted with empty body | `DELETE /api/students/:id` |
| `400 Bad Request` | Invalid input or Mongo ID | `express-validator` failures, invalid `:id`, malformed JSON |
| `401 Unauthorized` | Authentication failed | Missing/invalid/expired Bearer JWT, invalid login credentials, revoked/reused refresh token |
| `403 Forbidden` | Origin / CSRF blocked | Disallowed CORS origin or untrusted cross-site cookie refresh |
| `404 Not Found` | Resource missing | Non-existent student ID or unknown route |
| `409 Conflict` | Unique constraint violation | Duplicate `rollNumber` or duplicate `email` |
| `429 Too Many Requests` | Rate limit exceeded | Excessive requests to `/api/auth/*` |
| `500 Internal Server Error` | Unexpected failure | Safely handled without exposing stack traces |

---

## 3. Data Models

### Student (`server/models/Student.js`)
- `name`: `String`, required, trimmed (2–100 chars)
- `rollNumber`: `String`, required, unique, trimmed (2–30 chars)
- `email`: `String`, required, unique, normalized lowercase & trimmed, validated email format
- `marks`: `Array` of `{ subject: String (required), score: Number (0–100) }`
- `enrolledAt`: `Date`, defaults to `Date.now`
- `isActive`: `Boolean`, defaults to `true`
- `averageMarks` (virtual/computed): average of `marks[].score` rounded to 2 decimal places, or `null` when `marks` is empty
- `createdAt`, `updatedAt`: automatic Mongoose timestamps

### User (`server/models/User.js`)
- `name`, `email` (unique, normalized), `passwordHash` (`bcryptjs`, `select: false`), `role` (`'user' | 'admin'`), `refreshTokens` (hashed token records with `tokenId`, `expiresAt`, `revokedAt`, `replacedByTokenId`).

### Contact (`server/models/Contact.js`)
- `name`, `email`, `subject`, `message`, plus timestamps. Used by the `/contact` page via `POST /api/contact`.

---

## 4. API Endpoints

### Health
- `GET /health` — Returns `{ status: "ok", port, database, timestamp }`.

### Students (`/api/students`)
> **Access Policy (Lab Demonstration):** Read-only `GET` endpoints are publicly accessible so the Dashboard and Directory load immediately for lab evaluation. All mutating endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) require `Authorization: Bearer <access_token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/students/stats` | Public | Aggregated `totalStudents`, `activeStudents`, `averageMarks`, `recentStudents` |
| `GET` | `/api/students` | Public | Paginated list supporting `page`, `limit`, `search`, `sort`, `order`, `isActive` |
| `GET` | `/api/students/:id` | Public | Fetch single student by MongoDB ObjectId |
| `POST` | `/api/students` | Bearer JWT | Create a new student (`201`) |
| `PUT` | `/api/students/:id` | Bearer JWT | Full representation replacement (`200`) |
| `PATCH` | `/api/students/:id` | Bearer JWT | Partial update of specified fields only (`200`) |
| `DELETE` | `/api/students/:id` | Bearer JWT | Delete student (`204`, empty body) |

#### Query Parameters for `GET /api/students`
Example:
```http
GET /api/students?page=1&limit=10&search=ra&sort=marks&order=desc
```
- `page` (default `1`, min `1`, max `10000`)
- `limit` (default `10`, min `1`, max `100`)
- `search` (case-insensitive regex-escaped match on `name`)
- `sort`: `name` | `rollNumber` | `email` | `enrolledAt` | `marks` | `createdAt`
- `order`: `asc` | `desc`
- `isActive`: `true` | `false`

Response:
```json
{
  "success": true,
  "data": [],
  "total": 42,
  "page": 1,
  "limit": 10,
  "totalPages": 5
}
```
When no records match, `totalPages` is `0`.

### Authentication (`/api/auth`)
Rate-limited with `express-rate-limit`.
- `POST /api/auth/register` — `{ name, email, password }` → `201` (hashes password with `bcryptjs`, never returns `passwordHash`)
- `POST /api/auth/login` — `{ email, password }` → `200` with `accessToken` (7d expiry), `refreshToken`, and sets `HttpOnly` `refreshToken` cookie
- `POST /api/auth/refresh` — Rotates refresh token (from `HttpOnly` cookie or request body), revokes previous token, detects reuse, returns new `accessToken` + `refreshToken`
- `POST /api/auth/logout` — Revokes active refresh token and clears `HttpOnly` cookie
- `GET /api/auth/me` — Returns current authenticated user profile (Bearer JWT required)

### Contact (`/api/contact`)
- `POST /api/contact` — Validates and persists `{ name, email, subject, message }` in MongoDB (`201`).

---

## 5. Authentication & Security Design Decisions

1. **No Refresh Tokens in `localStorage`:** The React client stores the short-lived in-memory `accessToken` only in JavaScript memory (`apiClient.js`). Browser session persistence across page reloads uses the `HttpOnly`, `SameSite=Lax` (`Secure` in production) `refreshToken` cookie scoped to `/api/auth`.
2. **Refresh Token Rotation & Reuse Detection:** Every refresh token is stored as a SHA-256 hash with a unique `jti` (`tokenId`). Calling `/api/auth/refresh` revokes the used token and issues a new pair. Replaying an already-revoked token triggers automatic revocation of all active refresh tokens for that user.
3. **CSRF Protection:** Cookie-authenticated endpoints (`/api/auth/refresh`, `/api/auth/logout`) enforce CORS origin allowlisting, `SameSite=Lax`, and cross-site `Origin` / `Sec-Fetch-Site` validation.
4. **Input & Mass-Assignment Protection:** `express-validator` validates and sanitizes every payload, MongoDB IDs are checked before querying, search regexes are escaped, and controllers explicitly whitelist updatable student fields so internal fields (`_id`, `createdAt`, `updatedAt`) cannot be overwritten.
5. **Safe Logging & Error Responses:** Request logs omit bodies, passwords, and tokens. Centralized error middleware maps Mongoose `CastError` (`400`), `ValidationError` (`400`), and duplicate key `11000` (`409`) without leaking stack traces.

---

## 6. MongoDB Setup & Environment Variables

### Prerequisite: MongoDB
Install **MongoDB Community Server** locally (running on `mongodb://127.0.0.1:27017`) or create a free **MongoDB Atlas** cluster and obtain your connection string.

> Note: Automated tests (`npm test` in `server/`) use `mongodb-memory-server` so they run cleanly in an isolated database without touching development data.

### Configure Environment Files
Copy the example files and replace placeholder values with real configuration:

```bash
# Backend
cp server/.env.example server/.env

# Frontend
cp client/.env.example client/.env
```

`server/.env` variables:
- `PORT=3001`
- `MONGODB_URI=mongodb://127.0.0.1:27017/student_api`
- `JWT_SECRET=<at least 32 random characters>`
- `JWT_EXPIRES_IN=7d`
- `JWT_REFRESH_SECRET=<separate 32+ random characters>`
- `JWT_REFRESH_EXPIRES_IN=7d`
- `CLIENT_ORIGIN=http://localhost:5173`
- `NODE_ENV=development`
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (optional, used only by `npm run seed`)

`client/.env` variables:
- `VITE_API_BASE_URL=http://localhost:3001/api`

---

## 7. Installation & Running Locally

### Terminal 1 — Backend (`http://localhost:3001`)
```bash
cd server
npm install
# Create server/.env from server/.env.example and set JWT_SECRET & MONGODB_URI
npm run seed   # Optional: populate 12 sample students
npm run dev
```

### Terminal 2 — Frontend (`http://localhost:5173`)
```bash
cd client
npm install
# Create client/.env from client/.env.example
npm run dev
```

Or from the project root:
```bash
npm run install:all
npm run dev:server
npm run dev:client
```

---

## 8. API Testing

### Automated Backend Test Suite
```bash
cd server
npm test
```

### Postman Collection
Import [Student-API.postman_collection.json](./postman/Student-API.postman_collection.json) into Postman. The Login and Create requests automatically populate `accessToken`, `refreshToken`, and `studentId` collection variables.

### Quick `curl` Verification
```bash
# Health check
curl http://localhost:3001/health

# Register & Login
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Demo User\",\"email\":\"demo@college.edu\",\"password\":\"DemoPass123!\"}"

curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"demo@college.edu\",\"password\":\"DemoPass123!\"}"

# Paginated, searched, sorted students
curl "http://localhost:3001/api/students?page=1&limit=5&search=a&sort=marks&order=desc"
```

---

## 9. Troubleshooting

- **`Startup aborted: JWT_SECRET must be set`**: Create `server/.env` from `server/.env.example` and supply a strong secret (16+ chars).
- **`Failed to connect to MongoDB`**: Ensure the local `mongod` service is running on port `27017` or update `MONGODB_URI` to your MongoDB Atlas URI.
- **CORS error in browser**: Verify `CLIENT_ORIGIN` in `server/.env` matches the exact Vite URL (`http://localhost:5173`).
- **`API Offline` badge in React UI**: Confirm the Express server is running on port `3001` and `client/.env` points `VITE_API_BASE_URL` to `http://localhost:3001/api`.
