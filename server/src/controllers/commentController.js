const Comment = require('../models/Comment');
const Issue = require('../models/Issue');
const { ROLES } = require('../constants/enums');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { logActivity } = require('../utils/activityLogger');
const { findIssueByIdOrKey } = require('../utils/findIssue');

const listComments = asyncHandler(async (req, res) => {
  const issue = await findIssueByIdOrKey(req.params.issueId);
  const { page, limit, skip } = parsePagination(req.query, { limit: 50 });

  const filter = { issue: issue._id };
  const [comments, total] = await Promise.all([
    Comment.find(filter)
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name email role department jobTitle isActive')
      .lean(),
    Comment.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    data: comments,
    pagination: buildPaginationMeta(total, page, limit)
  });
});

const createComment = asyncHandler(async (req, res) => {
  const issue = await findIssueByIdOrKey(req.params.issueId);

  const comment = await Comment.create({
    issue: issue._id,
    author: req.user._id,
    body: req.body.body
  });

  await Issue.findByIdAndUpdate(issue._id, { $inc: { commentCount: 1 } });

  await logActivity({
    issue: issue._id,
    actor: req.user._id,
    action: 'comment_added',
    summary: `${req.user.name} commented on ${issue.key}`,
    metadata: {
      issueKey: issue.key,
      commentId: comment._id.toString()
    }
  });

  const populated = await Comment.findById(comment._id)
    .populate('author', 'name email role department jobTitle isActive')
    .lean();

  res.status(201).json({
    success: true,
    data: populated
  });
});

const updateComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);
  if (!comment) {
    throw ApiError.notFound('Comment not found', 'COMMENT_NOT_FOUND');
  }

  const isOwner = comment.author.equals(req.user._id);
  const isAdmin = req.user.role === ROLES.ADMIN;
  if (!isOwner && !isAdmin) {
    throw ApiError.forbidden('You can only edit your own comments.', 'COMMENT_EDIT_FORBIDDEN');
  }

  comment.body = req.body.body;
  comment.isEdited = true;
  comment.editedAt = new Date();
  await comment.save();

  const issue = await Issue.findById(comment.issue).select('key').lean();
  await logActivity({
    issue: comment.issue,
    actor: req.user._id,
    action: 'comment_updated',
    summary: `${req.user.name} edited a comment on ${issue ? issue.key : 'an issue'}`,
    metadata: {
      issueKey: issue ? issue.key : null,
      commentId: comment._id.toString()
    }
  });

  const populated = await Comment.findById(comment._id)
    .populate('author', 'name email role department jobTitle isActive')
    .lean();

  res.status(200).json({
    success: true,
    data: populated
  });
});

const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);
  if (!comment) {
    throw ApiError.notFound('Comment not found', 'COMMENT_NOT_FOUND');
  }

  const isOwner = comment.author.equals(req.user._id);
  const isAdmin = req.user.role === ROLES.ADMIN;
  if (!isOwner && !isAdmin) {
    throw ApiError.forbidden('You can only delete your own comments.', 'COMMENT_DELETE_FORBIDDEN');
  }

  await Comment.deleteOne({ _id: comment._id });
  const issue = await Issue.findByIdAndUpdate(
    comment.issue,
    { $inc: { commentCount: -1 } },
    { new: true }
  ).select('key commentCount');

  if (issue && issue.commentCount < 0) {
    issue.commentCount = 0;
    await issue.save();
  }

  await logActivity({
    issue: comment.issue,
    actor: req.user._id,
    action: 'comment_deleted',
    summary: `${req.user.name} deleted a comment on ${issue ? issue.key : 'an issue'}`,
    metadata: {
      issueKey: issue ? issue.key : null,
      commentId: comment._id.toString()
    }
  });

  res.status(200).json({
    success: true,
    data: {
      message: 'Comment deleted successfully',
      deletedId: comment._id.toString()
    }
  });
});

module.exports = { listComments, createComment, updateComment, deleteComment };
