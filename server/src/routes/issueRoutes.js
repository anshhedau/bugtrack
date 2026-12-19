const express = require('express');
const {
  listIssues,
  getIssue,
  createIssue,
  updateIssue,
  assignIssue,
  deleteIssue
} = require('../controllers/issueController');
const { listComments, createComment } = require('../controllers/commentController');
const { listIssueActivities } = require('../controllers/activityController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../constants/enums');
const {
  issueIdParamValidator,
  issueIdRefParamValidator,
  createIssueValidator,
  updateIssueValidator,
  assignIssueValidator,
  listIssuesQueryValidator
} = require('../validators/issueValidators');
const { createCommentValidator } = require('../validators/commentValidators');

const router = express.Router();

router.use(authenticate);

router.get('/', listIssuesQueryValidator, validate, listIssues);
router.post('/', createIssueValidator, validate, createIssue);
router.get('/:id', issueIdParamValidator, validate, getIssue);
router.patch('/:id', updateIssueValidator, validate, updateIssue);
router.patch('/:id/assign', assignIssueValidator, validate, assignIssue);
router.delete(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.MANAGER),
  issueIdParamValidator,
  validate,
  deleteIssue
);

router.get('/:issueId/comments', issueIdRefParamValidator, validate, listComments);
router.post('/:issueId/comments', createCommentValidator, validate, createComment);
router.get('/:issueId/activities', issueIdRefParamValidator, validate, listIssueActivities);

module.exports = router;
