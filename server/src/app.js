import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'crypto';
import env from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import errorHandler from './middleware/errorHandler.js';
import logger from './utils/logger.js';
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import organisationsRoutes from './modules/organisations/organisations.routes.js';
import recipientsRoutes from './modules/recipients/recipients.routes.js';
import categoriesRoutes from './modules/categories/categories.routes.js';
import verificationRoutes from './modules/verification/verification.routes.js';
import path from 'path';
import listingsRoutes from './modules/listings/listings.routes.js';
import matchingRoutes from './modules/matching/matching.routes.js';
import requestsRoutes from './modules/requests/requests.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import { NotFoundError } from './utils/errors.js';

const app = express();

// Trust reverse proxy (Render/Vercel TLS termination) in production
if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security headers (allow cross-origin static upload loading from Vercel frontend)
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS configuration (strict origin allowlist; supports comma-separated origins)
const allowedOrigins = (env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Request body parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Request tracking & correlation ID middleware
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || randomUUID();
  res.setHeader('x-request-id', req.id);
  const start = Date.now();
  res.on('finish', () => {
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`, {
      requestId: req.id,
      ip: req.ip,
      statusCode: res.statusCode,
    });
  });
  next();
});

// Rate limiter on API endpoints
app.use('/api/', apiLimiter);

// Liveness Health Check (Public, no auth)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: 'FoodBridge API',
    city: 'Jaipur',
  });
});

// Root API welcome / version info
app.get('/api/v1', (req, res) => {
  res.status(200).json({
    name: 'FoodBridge API',
    version: '1.0.0',
    documentation: '/docs',
    city: 'Jaipur, Rajasthan',
    humanConsumptionOnly: true,
  });
});

// Feature Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/organisations', organisationsRoutes);
app.use('/api/v1/recipients', recipientsRoutes);
app.use('/api/v1/categories', categoriesRoutes);
app.use('/api/v1/verification', verificationRoutes);
app.use('/api/v1/listings', listingsRoutes);
app.use('/api/v1/listings', matchingRoutes);
app.use('/api/v1/requests', requestsRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/reports', reportsRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

// Static uploads directory
app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR || './uploads')));

// Fallback 404 handler
app.use((req, res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
});

// Centralized error handler
app.use(errorHandler);

export default app;
