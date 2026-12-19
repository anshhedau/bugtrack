const express = require('express');
const {
  listUsers,
  listAssignableUsers,
  getUserById,
  updateUserRole,
  updateUserStatus
} = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../constants/enums');
const {
  userIdParamValidator,
  updateUserRoleValidator,
  updateUserStatusValidator,
  listUsersQueryValidator
} = require('../validators/userValidators');

const router = express.Router();

router.use(authenticate);

router.get('/assignable', listAssignableUsers);
router.get('/', listUsersQueryValidator, validate, listUsers);
router.get('/:id', userIdParamValidator, validate, getUserById);
router.patch('/:id/role', authorize(ROLES.ADMIN), updateUserRoleValidator, validate, updateUserRole);
router.patch(
  '/:id/status',
  authorize(ROLES.ADMIN),
  updateUserStatusValidator,
  validate,
  updateUserStatus
);

module.exports = router;
