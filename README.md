# FastBed eCommerce Platform

FastBed is now a full-stack eCommerce starter with a React frontend, an Express API, Redux state management, JWT auth, role-based admin actions, and a Razorpay webhook endpoint.

## Stack

- React.js
- Redux Toolkit
- Node.js
- Express.js
- MongoDB-ready data layer with local JSON fallback for demo runs
- Local JSON persistence for demo data
- JWT authentication and RBAC
- Razorpay webhook verification endpoint

## Run locally

1. Install dependencies in the project root:
   ```bash
   npm install
   ```
2. Install client dependencies:
   ```bash
   cd client
   npm install
   ```
3. Start both apps from the project root:
   ```bash
   npm run dev
   ```
   Or on Windows, run `run.bat` from the project root.
4. Open:
   - Frontend: http://localhost:5173
   - API health: http://localhost:3000/api/health

## Demo accounts

- Admin: admin@fastbed.local / Admin@123
- User: demo@fastbed.local / Demo@123

## Features

- Product catalog with search and category filters
- Featured project highlights on the homepage
- Cart and checkout flow
- JWT login/register
- Admin inventory management
- Orders endpoint for placement and tracking
- Razorpay webhook verification stub

## Notes

- This repo uses local JSON storage so it runs without MongoDB.
- The old hospital/EJS files remain in the repo but are no longer used by the new app.
- The homepage now includes cleaner project highlight cards and a larger catalog seed.
- If you want a true MongoDB-backed version next, I can swap the JSON store for Mongoose models and add real collection schemas.
