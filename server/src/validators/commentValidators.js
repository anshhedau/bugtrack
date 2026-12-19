const { body, param } = require('express-validator');
const mongoose = require('mongoose');
const { issueIdRefParamValidator } = require('./issueValidators');

const commentIdParamValidator = [
  param('commentId')
    .custom((val) => mongoose.Types.ObjectId.isValid(val))
    .withMessage('Invalid comment ID')
];

const createCommentValidator = [
  ...issueIdRefParamValidator,
  body('body')
    .trim()
    .notEmpty()
    .withMessage('Comment cannot be empty')
    .isLength({ min: 1, max: 3000 })
    .withMessage('Comment cannot exceed 3000 characters')
];

const updateCommentValidator = [
  ...commentIdParamValidator,
  body('body')
    .trim()
    .notEmpty()
    .withMessage('Comment cannot be empty')
    .isLength({ min: 1, max: 3000 })
    .withMessage('Comment cannot exceed 3000 characters')
];

module.exports = {
  commentIdParamValidator,
  createCommentValidator,
  updateCommentValidator
};
