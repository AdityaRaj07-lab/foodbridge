# FoodBridge: Deployment Guide

> **Important:** This guide contains informational deployment instructions only. Cloud infrastructure has not been deployed for this local research MVP.

This guide outlines recommended deployment configurations across modern cloud hosting providers for frontend, backend, and PostgreSQL database.

---

## Recommended Free-Tier Architecture

| Component | Target Provider | Operational Notes & Current Free-Tier Terms |
|---|---|---|
| **Frontend** | Vercel or Netlify | **Vercel Hobby:** Free, 100 GB/month bandwidth, automatic SSL, Vite preset.<br>**Netlify Starter:** Free, 100 GB/month bandwidth, 300 build mins/month. |
| **Backend** | Render Web Service | **Render Free Web Service:** 512 MB RAM, 0.1 CPU, 750 instance hours/month. Sleeps after 15 minutes of inactivity (cold starts ~50s). Ephemeral disk (uploads do not persist). |
| **Database** | Neon or Supabase | **Neon Free Tier:** 0.5 GiB storage, serverless connection pooling, auto-suspend when idle.<br>**Supabase Free Tier:** 500 MB storage, managed PostgreSQL, pauses after 7 days of inactivity. |

---

## 1. Database Setup (Neon or Supabase)

1. Create a free PostgreSQL instance on [Neon](https://neon.tech) or [Supabase](https://supabase.com).
2. Obtain your pooled connection string with SSL enabled:
   ```env
   DATABASE_URL="postgresql://user:password@ep-host.region.aws.neon.tech/foodbridge?sslmode=require"
   ```
3. Run database migrations and seed script from your local CLI or CI runner:
   ```bash
   npx prisma migrate deploy
   npm run seed
   ```

---

## 2. Backend Deployment (Render)

1. Connect your GitHub repository to [Render](https://render.com) and create a **New Web Service**.
2. Configure settings:
   - **Root Directory:** `server`
   - **Environment:** `Node`
   - **Build Command:** `npm install && npx prisma generate`
   - **Start Command:** `npm start`
3. Configure Environment Variables in the Render Dashboard:
   ```env
   NODE_ENV=production
   PORT=10000
   DATABASE_URL=<your-neon-or-supabase-url>
   JWT_ACCESS_SECRET=<random-32-character-secret>
   JWT_REFRESH_SECRET=<random-32-character-secret>
   CLIENT_ORIGIN=https://your-frontend.vercel.app
   ADMIN_EMAIL=admin@foodbridge.local
   ADMIN_PASSWORD=<strong-admin-password>
   EMAIL_ENABLED=false
   UPLOAD_DIR=./uploads
   ```

---

## 3. Frontend Deployment (Vercel or Netlify)

### Option A: Vercel
1. Import repository on [Vercel](https://vercel.com).
2. Framework Preset: **Vite**
3. **Root Directory:** `client`
4. **Build Command:** `npm run build`
5. **Output Directory:** `dist`
6. Add Environment Variable:
   ```env
   VITE_API_URL=https://your-backend.onrender.com/api/v1
   ```

### Option B: Netlify
1. Connect repository on [Netlify](https://netlify.com).
2. **Base directory:** `client`
3. **Build command:** `npm run build`
4. **Publish directory:** `client/dist`
5. Add Environment Variable:
   ```env
   VITE_API_URL=https://your-backend.onrender.com/api/v1
   ```

---

## 4. Operational Considerations & Caveats

### Cold Starts on Free Tiers
- Render spins down free web service containers after 15 minutes of inactivity.
- The first inbound request to an idle backend will experience a **30 to 50 second cold start** delay while the container boots.
- *Mitigation for demos:* Send a ping request to `/health` 1 minute before demonstrations, or use an automated uptime monitor (e.g. UptimeRobot) to ping every 10 minutes.

### Non-Persistent (Ephemeral) Disks
- Free containers on Render do not have persistent disk storage. Local uploads in `./uploads` are wiped whenever the service restarts or redeploys.
- *Mitigation for production:* Replace local disk storage in `server/src/middleware/upload.js` with an S3-compatible cloud object store (e.g., Cloudflare R2, AWS S3, or Supabase Storage), or accept that demo food photos are ephemeral across dyno cycles.
