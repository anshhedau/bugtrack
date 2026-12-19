const { getDBHealth } = require('../config/db');
const { env } = require('../config/env');

function getHealth(_req, res) {
  const db = getDBHealth();
  const isHealthy = db.isHealthy;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    data: {
      status: isHealthy ? 'ok' : 'degraded',
      service: 'bugtrack-api',
      environment: env.nodeEnv,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        status: db.status
      }
    }
  });
}

module.exports = { getHealth };
