# RentPEasy — Property Rental Platform

A full-stack property rental platform: **Java Spring Boot** (backend) + **React/Vite** (frontend) + **PostgreSQL**.

## Project structure

```
rentpeasy/
├── backend-java/          # Spring Boot backend (Gradle)
│   ├── src/
│   ├── build.gradle
│   ├── gradlew / gradlew.bat
│   └── Dockerfile
├── frontend/               # React + Vite frontend
│   ├── src/
│   ├── package.json
│   └── .env               # not committed — see "Frontend config" below
├── docker-compose.yml      # Postgres + backend only (see "Running it")
└── README.md
```

## Prerequisites

- Java 17 (Eclipse Temurin recommended)
- Node.js 18+ and npm
- Docker + Docker Compose (optional — see below) **or** a local PostgreSQL 16 install

## ⚠️ Before this goes anywhere near a real user

`backend-java/src/main/resources/application.properties` has:
```
app.otp.master-code=000000
```
This is a dev-only bypass — entering `000000` on the OTP screen verifies ANY phone/email without a real code. **Delete this line (or blank it) before this is used by anyone outside the dev team.**

Also hardcoded there for local dev convenience (fine for testing, should be rotated for a real deployment): the JWT secret, the Postgres password, and the SMS/Email provider credentials (Mailtrap/Twilio placeholders).

## Running it

### Option A — Docker (backend + database only)

```bash
docker-compose up
```
This builds and starts the Spring Boot backend (port **8001**) and a PostgreSQL 16 database together — nothing to install except Docker itself. The frontend is **not** included in `docker-compose.yml` (it isn't dockerized yet), so run it separately:

```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:8080** (the frontend's dev server proxies `/api` requests to the backend on 8001 — this is why `npm run dev`, not a production build, is what you want for local use).

### Option B — Fully local (no Docker)

1. Install PostgreSQL 16, create a database named `rentpeeasy`.
2. Update `backend-java/src/main/resources/application.properties` (or set env vars `DATABASE_URL` / `DATABASE_USERNAME` / `DATABASE_PASSWORD`) to match.
3. Run the backend:
   ```bash
   cd backend-java
   ./gradlew bootRun        # Mac/Linux
   gradlew.bat bootRun      # Windows
   ```
4. Run the frontend (separate terminal):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
5. Open **http://localhost:8080**.

## Frontend config (`frontend/.env`)

`.env` is git-ignored (never commit real config/secrets), so it needs to be created manually after cloning:

```
VITE_BACKEND_URL=http://localhost:8001
VITE_CLOUDINARY_CLOUD_NAME=<your Cloudinary cloud name>
VITE_CLOUDINARY_UPLOAD_PRESET=<your Cloudinary unsigned upload preset>
```
Cloudinary (free tier) is used for image uploads — sign up at cloudinary.com, and under Settings → Upload → Upload presets, add an **unsigned** preset.

## Database schema

Managed entirely by **Liquibase** (`backend-java/src/main/resources/db/changelog/`) — it runs automatically on backend startup. There is no separate SQL file to run manually.

## Real OTP delivery

Out of the box, SMS/email OTP codes go through placeholder Twilio/Mailtrap config and won't actually be delivered. To send real codes, fill in real provider credentials in `application.properties` (or the matching env vars): `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM_NUMBER` for SMS, `MAIL_HOST` / `MAIL_USERNAME` / `MAIL_PASSWORD` for email.
