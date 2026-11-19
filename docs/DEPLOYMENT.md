# FoodBridge: Deployment Guide

This guide outlines deployment steps for FoodBridge across modern cloud hosting providers.

## Recommended Free-Tier Architecture

| Component | Target Provider | Operational Notes & Free-Tier Limits |
|---|---|---|
| **Frontend** | Vercel / Netlify | Continuous deployment from Git. Automatic SSL and CDN edge caching. |
| **Backend** | Render Web Service | Free web service instances spin down after 15 minutes of inactivity (cold starts ~50s). Note: Disks are ephemeral on free tier; use local file storage in dev and cloud storage (Cloudinary / Supabase Storage) in production. |
| **Database** | Neon / Supabase | Managed PostgreSQL. Both provide free tiers with standard connection pooling and connection limits. Neon scales to zero when idle. |

## 1. Database Setup (Neon / Supabase)
1. Create a PostgreSQL project on Neon (`https://neon.tech`) or Supabase (`https://supabase.com`).
2. Copy the pooled or direct connection string:
   ```env
   DATABASE_URL="postgresql://user:password@ep-host.region.aws.neon.tech/foodbridge?sslmode=require"
   ```
3. Run migrations and seed from your build machine or CI pipeline:
   ```bash
   npx prisma migrate deploy
   node prisma/seed.js
   ```

## 2. Backend Deployment (Render)
1. Create a **New Web Service** connected to your repository.
2. Root Directory: `server`
3. Environment: `Node`
4. Build Command: `npm install && npx prisma generate`
5. Start Command: `npm start`
6. Add Environment Variables:
   - `NODE_ENV=production`
   - `PORT=10000`
   - `DATABASE_URL=<your-postgres-url>`
   - `JWT_ACCESS_SECRET=<min-32-chars-random-secret>`
   - `JWT_REFRESH_SECRET=<min-32-chars-random-secret>`
   - `CLIENT_ORIGIN=https://your-frontend.vercel.app`
   - `ADMIN_EMAIL=admin@foodbridge.local`
   - `ADMIN_PASSWORD=<secure-admin-password>`
   - `EMAIL_ENABLED=false`

## 3. Frontend Deployment (Vercel)
1. Import repository on Vercel.
2. Framework Preset: `Vite`
3. Root Directory: `client`
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Environment Variables:
   - `VITE_API_URL=https://your-backend.onrender.com/api/v1`

## 4. Cold Start & Ephemeral Storage Warnings
- **Free Instance Sleep:** On Render free tier, the backend will sleep after 15 minutes of inactivity. The first request may take 30-50 seconds.
- **Disk Ephemerality:** Free container file systems do not persist across restarts. Uploaded photos will reset on dyno restarts unless backed by Cloudinary or S3-compatible object storage.
