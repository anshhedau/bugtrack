const Activity = require('../models/Activity');

async function logActivity({ issue = null, actor, action, summary, metadata = {} }) {
  try {
    return await Activity.create({
      issue,
      actor,
      action,
      summary,
      metadata
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('Failed to record activity:', err.message);
    }
    return null;
  }
}

module.exports = { logActivity };
