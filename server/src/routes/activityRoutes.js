const express = require('express');
const { listActivities } = require('../controllers/activityController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', listActivities);

module.exports = router;
