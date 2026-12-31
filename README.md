live link : https://eprsaas-client.onrender.com

# Mini ERP System — React + MongoDB

A professional Mini ERP starter built with **React + Vite + TypeScript + Tailwind CSS** on the frontend and **Express + MongoDB/Mongoose** on the backend.

## Included modules

- Authentication: registration, login, JWT-protected routes
- Dashboard: products, customers, suppliers, purchases, sales, revenue
- Product Management: full CRUD
- Customer Management: full CRUD
- Supplier Management: full CRUD
- Purchase Management: create, update, delete, stock auto-increase/reversal
- Sales Management: create, update, delete, stock auto-deduction/restoration
- Invoice Generation: printable invoice page for every sale
- Reports: product, customer, supplier, purchase, and sales reports

## Project structure

```txt
mini-erp-mern/
  client/   React + Vite + TypeScript + Tailwind UI
  server/   Express + TypeScript + MongoDB/Mongoose API
```

## Requirements

- Node.js 20+
- MongoDB Atlas or local MongoDB
- For transaction-backed stock updates, use MongoDB Atlas or a local replica set. If you use a simple standalone local MongoDB server, MongoDB transactions may fail.

## Setup

### 1. Backend

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev


### 2. Frontend

Open another terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open:

```txt
http://localhost:5173
```

## Environment variables

### server/.env

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/mini_erp
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### client/.env

```env
VITE_API_URL=http://localhost:5000/api
```

## API overview

```txt
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me
GET    /api/dashboard

GET    /api/products
POST   /api/products
GET    /api/products/:id
PUT    /api/products/:id
DELETE /api/products/:id

GET    /api/customers
POST   /api/customers
PUT    /api/customers/:id
DELETE /api/customers/:id

GET    /api/suppliers
POST   /api/suppliers
PUT    /api/suppliers/:id
DELETE /api/suppliers/:id

GET    /api/purchases
POST   /api/purchases
PUT    /api/purchases/:id
DELETE /api/purchases/:id

GET    /api/sales
POST   /api/sales
GET    /api/sales/:id
PUT    /api/sales/:id
DELETE /api/sales/:id

GET    /api/reports/products
GET    /api/reports/customers
GET    /api/reports/suppliers
GET    /api/reports/purchases?start=YYYY-MM-DD&end=YYYY-MM-DD
GET    /api/reports/sales?start=YYYY-MM-DD&end=YYYY-MM-DD
```

## Notes for production

- Replace `JWT_SECRET` with a long random value.
- Add role/permission middleware if you need multiple user roles.
- Add pagination for large data sets.
- Add validation with Zod/Joi for stricter input control.
- Add cloud file storage if you later need product images or invoice PDFs.
