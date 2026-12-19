const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');
const { env } = require('./config/env');
const ApiError = require('./utils/ApiError');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { sanitizeObjectKeys } = require('./utils/sanitize');

function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: env.isProduction
        ? {
            directives: {
              defaultSrc: ["'self'"],
              baseUri: ["'self'"],
              objectSrc: ["'none'"],
              frameAncestors: ["'none'"],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com'],
              imgSrc: ["'self'", 'data:'],
              scriptSrc: ["'self'"],
              connectSrc: ["'self'", ...env.clientOrigins]
            }
          }
        : false
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        // requests without Origin (curl, mobile apps, server-to-server)
        if (!origin) return callback(null, true);
        if (env.clientOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(
          ApiError.forbidden(`Origin ${origin} is not allowed by CORS`, 'CORS_BLOCKED')
        );
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );

  if (!env.isTest) {
    app.use(morgan(env.isProduction ? 'combined' : 'dev'));
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use((req, _res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeObjectKeys(req.body);
    }
    if (req.query && typeof req.query === 'object') {
      req.query = sanitizeObjectKeys(req.query);
    }
    next();
  });

  app.use('/api', apiLimiter, routes);

  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  const shouldServeStatic =
    env.isProduction &&
    process.env.SERVE_STATIC !== 'false' &&
    fs.existsSync(path.join(clientDistPath, 'index.html'));

  if (shouldServeStatic) {
    app.use(express.static(clientDistPath));
    app.get(/^\/(?!api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.status(200).json({
        success: true,
        data: {
          name: 'BugTrack API',
          version: '1.0.0',
          health: '/api/health'
        }
      });
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
