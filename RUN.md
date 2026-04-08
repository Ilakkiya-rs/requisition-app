# How to Run the Application

## Tech Stack

- **Backend:** Node.js (JavaScript), Express, PostgreSQL, JWT (jsonwebtoken), bcrypt
- **Frontend:** React, Vite, Tailwind CSS

## Project Structure

```
Requisition/
├── server/                 # Backend (Node.js / JavaScript)
│   ├── index.js            # Express app, API routes, JWT auth
│   ├── db.js               # PostgreSQL pool
│   ├── auth.js             # Password hashing (bcrypt)
│   ├── schema.sql          # DB schema (no static users)
│   ├── init-db.js          # Run schema against DB
│   ├── .env                # DB and JWT config
│   ├── package.json
│   └── scripts/
│       ├── seed-users.js   # Create demo users (hashed passwords)
│       ├── smoke-test.js
│       └── ...
├── requisition-app/        # Frontend (React + Vite)
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── pages/
│   │   ├── components/
│   │   ├── store/          # AuthContext, etc.
│   │   └── services/       # api.js (calls backend), auth.js
│   ├── package.json
│   └── vite.config.js
├── package.json
└── RUN.md                  # This file
```

## Prerequisites

- Node.js (v14+)
- PostgreSQL running (default port in `.env`: 55433)

## 1. Environment

- In `server/` create or edit `.env`:

  ```
  DB_USER=postgres
  DB_PASSWORD=postgres
  DB_HOST=localhost
  DB_NAME=PTF_Requisition
  DB_PORT=55433
  PORT=5000
  JWT_SECRET=your-super-secret-jwt-key-change-in-production-with-strong-random-string-min-32-chars
  JWT_EXPIRY=24h
  ```

## 2. Database

- Create the database (e.g. `PTF_Requisition`) in PostgreSQL.
- Apply schema and seed users:

  ```bash
  cd server
  node init-db.js
  npm run seed-users
  ```

  After seeding, you can log in with:

  - **Admin:** admin@test.com / admin123  
  - **Team:** team@test.com / team123  

  (Passwords are stored hashed; new users via Register use JWT.)

## 3. Install Dependencies

- Backend:

  ```bash
  cd server
  npm install
  ```

- Frontend:

  ```bash
  cd requisition-app
  npm install
  ```

## 4. Run

**Option A – Run both (if root has a script):**

```bash
npm start
```

**Option B – Run separately**

- Terminal 1 – Backend:

  ```bash
  cd server
  npm start
  ```

  Server runs at `http://localhost:5000`.

- Terminal 2 – Frontend:

  ```bash
  cd requisition-app
  npm run dev
  ```

  App runs at the URL Vite prints (e.g. `http://localhost:5173`).

## 5. Auth (JWT, no static users)

- Login and register use the real backend only (no mock/static users).
- Login: `POST /api/auth/login` with `{ email, password }` → returns JWT and user.
- Register: `POST /api/auth/register` with `{ teamName, email, password }` → creates user (hashed password), returns JWT and user.
- Protected routes send `Authorization: Bearer <token>`.
- Backend verifies JWT and uses `req.user` (id, email, role).

## 6. Optional: API smoke test

```bash
cd server
npm run smoke-test
```
