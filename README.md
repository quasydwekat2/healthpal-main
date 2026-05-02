# HealthPal

A full-stack app with an Express + TypeScript + MySQL backend and a React + Vite + TypeScript frontend.

Note: This project is primarily focused on the backend. It is built for Advanced Software Engineering course, which emphasizes backend architecture and design patterns. The frontend is included to exercise and demonstrate the API.

## Prerequisites
- Node.js (LTS recommended)
- npm or yarn
- XAMPP MySQL (start MySQL service)

---

## Server (API)
Path: `server/`

### .env (required)
Create `server/.env` or `server/.env.local`:

```
# Database Configuration
DB_HOST=[e.g., localhost]
DB_USER=[Your database username]
DB_PASS=[Your database password]
DB_NAME=healthpal

# Server Configuration
PORT=[Optional, defaults to 3000]

# Authentication
JWT_SECRET=[A strong, random secret key for JWT]

```

Notes:
- `PORT`: Optional. If empty, the server defaults to its internal configuration (commonly 3000). Set it if you want a custom port.
- `JWT_SECRET`: Use a strong, random value in production.
- Ensure XAMPP MySQL is running and a database named `healthpal` exists. The app will create/update tables on first run.

### Install & Run
```
cd server
npm install
npm run dev
```

For production build:
```
cd server
npm run build
npm start
```

---

## Client (Web UI)
Path: `client/`

### .env (required)
Create `client/.env` or `client/.env.local`:

```
SERVER_URL=[Your backend URL, e.g., http://localhost:3000]
```

This should point to the running server URL.

### Install & Run
```
cd client
npm install
npm run dev
```

The Vite dev server usually runs at http://localhost:5173

For production build and preview:
```
cd client
npm run build
npm run preview
```

---

## Postman API Collection

Path: `postman.collection.json`

- Import this collection into Postman to explore and test the API.
- Variables included: `base_url`, `token`, `doctor_id`, `appointment_id`, `conversation_id`, `message_id`, `case_id`, `donation_id`, `item_id`, `guide_id`, `language`.
- Recommended flow:
  1. Set `{{base_url}}` to your server URL (e.g., http://localhost:3000).
  2. Run Auth → "Login (store token)" to populate `{{token}}` automatically.
  3. Use the other folders (Appointments, Messages, Inventory, Education, Mental, Sponsorships). Some requests chain IDs into variables for convenience.

---

## Development Notes
- Backend: Express, TypeScript, MySQL (mysql2), JWT, express-validator, CORS, Helmet, Rate Limiting.
- Frontend: React, Vite, TypeScript, React Router.
- All environment variables must be configured before running. XAMPP MySQL is required to provide the MySQL server.
