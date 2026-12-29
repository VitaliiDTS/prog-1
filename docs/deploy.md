# Deploying to Railway

[Railway](https://railway.com) runs the whole system in one project: the database, the API and the web app. The steps below follow its dashboard as of December 2026.

Railway reads `package.json`: it installs the packages, runs `npm run build` and starts the app with `npm start`. The `engines` field keeps it on Node.js 24.

## Before you start

- Push both repositories to GitHub.
- Create a random secret: `openssl rand -base64 48`.
- Choose a strong password for the admin. Do not reuse the one from your local `.env`.

## 1. The database

Create a project and add **PostgreSQL**. Keep the name `Postgres`, because the variables below refer to it. The migrations and the seed were checked on PostgreSQL 16 and 18.

## 2. The API

Add a service from the `prog-1` repository and rename it to `api`.

| Setting | Value |
| --- | --- |
| Pre-deploy command | `npm run db:release` |
| Healthcheck path | `/api/health` |
| Networking | Generate a domain |

Variables:

```
DATABASE_URL=${{Postgres.DATABASE_URL}}
WEB_ORIGIN=https://${{web.RAILWAY_PUBLIC_DOMAIN}}
JWT_SECRET=<the random secret>
SEED_ADMIN_EMAIL=<the admin's email>
SEED_ADMIN_PASSWORD=<the admin's password>
OSRM_URL=https://router.project-osrm.org
```

`npm run db:release` applies the migrations and then runs the seed before every deploy. The seed keeps the restaurants that are already there, but it finds them by name: a restaurant that the admin renamed is added again under its old name. It also sets the admin's password back to `SEED_ADMIN_PASSWORD`.

`MONOBANK_TOKEN` is optional. Without it the built-in test bank takes the payments. With it the payments go through monobank in test mode. A personal monobank token can also read the owner's accounts, so add it only for a demonstration and remove it afterwards.

`OSRM_URL` is optional too. With it the courier follows the streets, without it the map shows a straight line.

Do not set `PORT`: Railway sets it.

## 3. The web app

Add a service from the `prog-1-front` repository, rename it to `web` and generate a domain.

```
NEXT_PUBLIC_API_URL=https://${{api.RAILWAY_PUBLIC_DOMAIN}}/api
```

Next.js writes this address into the build. If the API gets another domain, redeploy the web app.

## 4. Check it

1. `https://<the API domain>/api/health` answers `{"status":"ok", ...}`.
2. The home page of the web app shows fifteen restaurants.
3. Create an account, order something, approve the payment in the test bank and watch the courier on the map.
4. Sign in as the admin and open `/admin`.

The database starts without customers and orders, so accounts from your computer do not exist there.
