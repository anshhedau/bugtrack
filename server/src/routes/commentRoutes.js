const express = require('express');
const { updateComment, deleteComment } = require('../controllers/commentController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  commentIdParamValidator,
  updateCommentValidator
} = require('../validators/commentValidators');

const router = express.Router();

router.use(authenticate);

router.patch('/:commentId', updateCommentValidator, validate, updateComment);
router.delete('/:commentId', commentIdParamValidator, validate, deleteComment);

module.exports = router;
