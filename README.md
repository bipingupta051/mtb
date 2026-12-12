# Myapp

Myapp is a shopkeeper-focused billing and inventory app. Its three-tier architecture keeps the React UI, REST API, and PostgreSQL database separate:

```text
Browser (React + Vite)
       │ /api requests
       ▼
Express API (Node.js)
       │ SQL queries
       ▼
PostgreSQL
```

The browser never connects directly to the database. Shopkeepers register an account for a shop, then sign in to manage invoices, products, and customers. Passwords are hashed with bcrypt; the API issues an HttpOnly session cookie.

## Features

- Shopkeeper registration and sign-in
- Shop-scoped invoice, product, and customer data
- Dashboard metrics and sales history from PostgreSQL
- Itemized invoices with automatic totals and random invoice numbers
- Shop image uploads saved to PostgreSQL and printed on invoice PDFs
- Downloadable invoice PDFs branded with the shop name and a storefront illustration
- UPI, card, cash, or bank payment method
- Product creation and stock tracking
- PostgreSQL schema migrations

This is an MVP. Product editing/deletion, invoice status updates, password reset, and production deployment are not implemented yet.

## Requirements

- Node.js 20 or later and npm
- Docker Desktop with Docker Compose **or** a reachable PostgreSQL database

## Run locally with Docker

From the project directory, create your local environment file:

```powershell
Copy-Item .env.example .env
```

Open `.env` and set `JWT_SECRET` to a unique random value of at least 32 characters. For local Docker development, keep `POSTGRES_PASSWORD` and the password in `DATABASE_URL` identical. The checked-in `.env.example` uses a placeholder password; replace it before using the app.

Start PostgreSQL, install packages, apply the schema, and start the frontend and API:

```powershell
docker compose up -d db
npm install
npm run db:migrate
npm run dev:all
```

Open [http://localhost:5173](http://localhost:5173), choose **I'm new — create an account**, and register your shopkeeper account. The frontend is served by Vite; its `/api` requests are proxied to the Express API on port 4000.

## Build and push the three-tier Docker app

The Compose stack contains the React frontend, Express API, and PostgreSQL database. The frontend image uses Nginx to serve the built app and proxy `/api` requests to the API container. PostgreSQL uses the official image; only the frontend and API images need to be pushed to Docker Hub.

1. Create Docker Hub repositories named `myapp-api` and `myapp-frontend` under your account. Copy `.env.example` to `.env` if you have not already, then set `DOCKERHUB_USERNAME` to your Docker Hub username, `POSTGRES_PASSWORD` to a private password, and `JWT_SECRET` to a unique random value of at least 32 characters.
2. Leave `DOCKER_DATABASE_URL` blank to use the local Compose database. To use Neon instead, set it to your Neon connection URL.
3. Sign in to Docker Hub and build and push the application images:

   ```powershell
   docker login
   docker compose build api frontend
   docker compose push api frontend
   ```

4. To run the full stack locally, use `docker compose up -d` and open [http://localhost:8080](http://localhost:8080). The API applies pending database migrations before starting.

For production behind HTTPS, set `COOKIE_SECURE=true` and configure `WEB_ORIGINS_DOCKER` to your public frontend origin. Do not put Docker Hub credentials, Neon URLs, or real secrets in the image or commit them to GitHub.

## Use a hosted PostgreSQL free tier

You can use a PostgreSQL provider with a free development tier (for example, [Neon](https://neon.tech/)) instead of Docker. Free-tier limits and availability are set by the provider and can change.

1. Create a PostgreSQL database with the provider.
2. Set `DATABASE_URL` in `.env` to the provider's connection string (including `sslmode=require` if the provider requires it).
3. Set a private `JWT_SECRET` of at least 32 characters.
4. Run `npm install`, `npm run db:migrate`, and `npm run dev:all`. Migrations add invoice line items, random invoice codes, and optional shop images without deleting existing invoices.

Do not start the local `db` container when using a hosted database.

## Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite frontend |
| `npm run api:dev` | Start the API with automatic reload |
| `npm run dev:all` | Start frontend and API together |
| `npm run db:migrate` | Apply pending PostgreSQL migrations |
| `npm run build` | Type-check and create production frontend/API builds |
| `npm run api:start` | Start the compiled API |

The local database uses a named Docker volume, so its data remains when the container stops. Keep `.env` private and never commit real credentials. Production hosting also requires HTTPS, a secure secret, and a deployment setup that routes `/api` requests to the API.

## Project structure

```text
src/                  React UI and API client
backend/src/           Express API, authentication, and database connection
backend/migrations/    PostgreSQL schema migrations
src/invoicePdf.ts      Branded invoice PDF generation
docker-compose.yml     Local PostgreSQL service
.env.example           Local configuration template
create_myapp_presentation.py
myapp_architecture.pptx
```

## Project presentation

The editable product and architecture deck can be regenerated with Python:

```powershell
python -m pip install -r requirements.txt
python create_myapp_presentation.py
```

## Security notes

- Registration and sign-in accept shopkeeper accounts only.
- Passwords are stored as bcrypt hashes, not plaintext.
- Session tokens are held in HttpOnly cookies and API routes scope data to the authenticated shop.
- Keep `.env` out of source control and use HTTPS in production.
