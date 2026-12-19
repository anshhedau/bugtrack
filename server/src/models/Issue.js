const mongoose = require('mongoose');
const {
  ISSUE_TYPES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_SEVERITIES,
  ISSUE_ENVIRONMENTS,
  RESOLVED_STATUSES
} = require('../constants/enums');

const issueSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters']
    },
    description: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters']
    },
    type: {
      type: String,
      enum: ISSUE_TYPES,
      default: 'bug'
    },
    priority: {
      type: String,
      enum: ISSUE_PRIORITIES,
      default: 'medium'
    },
    status: {
      type: String,
      enum: ISSUE_STATUSES,
      default: 'open'
    },
    severity: {
      type: String,
      enum: [...ISSUE_SEVERITIES, null],
      default: null
    },
    labels: {
      type: [String],
      default: [],
      validate: {
        validator(arr) {
          return (
            Array.isArray(arr) &&
            arr.length <= 10 &&
            arr.every((tag) => typeof tag === 'string' && tag.trim().length > 0 && tag.length <= 30)
          );
        },
        message: 'Labels must be up to 10 non-empty strings (max 30 characters each)'
      },
      set(arr) {
        if (!Array.isArray(arr)) return [];
        const unique = new Set(
          arr
            .map((tag) => String(tag).trim().toLowerCase())
            .filter(Boolean)
        );
        return Array.from(unique);
      }
    },
    environment: {
      type: String,
      enum: ISSUE_ENVIRONMENTS,
      default: 'production'
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter is required']
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    dueDate: {
      type: Date,
      default: null
    },
    resolvedAt: {
      type: Date,
      default: null
    },
    commentCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

issueSchema.index({ status: 1, priority: 1, createdAt: -1 });
issueSchema.index({ assignee: 1, status: 1 });
issueSchema.index({ reporter: 1, createdAt: -1 });
issueSchema.index({ type: 1, createdAt: -1 });
issueSchema.index({ title: 'text', description: 'text', key: 'text', labels: 'text' });

issueSchema.pre('save', function syncResolvedAt(next) {
  if (this.isModified('status')) {
    if (RESOLVED_STATUSES.includes(this.status)) {
      if (!this.resolvedAt) {
        this.resolvedAt = new Date();
      }
    } else {
      this.resolvedAt = null;
    }
  }
  next();
});

module.exports = mongoose.model('Issue', issueSchema);
