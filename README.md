# CineBook

## Local development

Requirements: Node.js 24 and a running MySQL database.

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create a root `.env` file based on `.env.example` and set `DATABASE_URL` to your development database. Do not commit `.env`.
3. Create the database in MySQL, then apply the schema migrations:

   ```bash
   npm run db:migrate
   ```

4. Seed movies and sample showtimes, then start Next.js:

   ```bash
   npm run db:seed:movies
   npm run db:seed:demo-schedules
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Authentication

Registration, login, logout, session lookup, and profile-name updates use the `/api/auth` route handlers. Passwords are stored as scrypt hashes. Session tokens are random, stored as hashes in MySQL, and sent to the browser in an HttpOnly cookie. Apply `npm run db:migrate` before using the authentication routes.
