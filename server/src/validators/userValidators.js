const { body, param, query } = require('express-validator');
const mongoose = require('mongoose');
const { ROLE_LIST } = require('../constants/enums');

const userIdParamValidator = [
  param('id')
    .custom((val) => mongoose.Types.ObjectId.isValid(val))
    .withMessage('Invalid user ID')
];

const updateUserRoleValidator = [
  ...userIdParamValidator,
  body('role')
    .isIn(ROLE_LIST)
    .withMessage(`Role must be one of: ${ROLE_LIST.join(', ')}`)
];

const updateUserStatusValidator = [
  ...userIdParamValidator,
  body('isActive')
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

const listUsersQueryValidator = [
  query('role')
    .optional()
    .isIn([...ROLE_LIST, ''])
    .withMessage(`Role must be one of: ${ROLE_LIST.join(', ')}`),
  query('isActive')
    .optional()
    .isIn(['true', 'false', ''])
    .withMessage('isActive must be true or false'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
];

module.exports = {
  userIdParamValidator,
  updateUserRoleValidator,
  updateUserStatusValidator,
  listUsersQueryValidator
};
