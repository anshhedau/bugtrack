const Issue = require('../models/Issue');
const Activity = require('../models/Activity');
const {
  ISSUE_STATUSES,
  ISSUE_PRIORITIES,
  ISSUE_TYPES,
  RESOLVED_STATUSES
} = require('../constants/enums');
const asyncHandler = require('../utils/asyncHandler');

function fillCounts(keys, aggregationRows) {
  const lookup = new Map(aggregationRows.map((row) => [row._id, row.count]));
  return keys.map((key) => ({ key, count: lookup.get(key) || 0 }));
}

const getSummary = asyncHandler(async (_req, res) => {
  const now = new Date();
  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setUTCHours(0, 0, 0, 0);
  fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 13);

  const [
    statusRows,
    priorityRows,
    typeRows,
    criticalOpenCount,
    unassignedCount,
    resolutionStats,
    createdTrendRows,
    resolvedTrendRows,
    workloadRows,
    recentActivities
  ] = await Promise.all([
    Issue.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Issue.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Issue.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
    Issue.countDocuments({
      priority: 'critical',
      status: { $nin: RESOLVED_STATUSES }
    }),
    Issue.countDocuments({
      assignee: null,
      status: { $nin: RESOLVED_STATUSES }
    }),
    Issue.aggregate([
      { $match: { resolvedAt: { $ne: null } } },
      {
        $project: {
          resolutionMs: { $subtract: ['$resolvedAt', '$createdAt'] }
        }
      },
      { $match: { resolutionMs: { $gte: 0 } } },
      {
        $group: {
          _id: null,
          avgMs: { $avg: '$resolutionMs' }
        }
      }
    ]),
    Issue.aggregate([
      { $match: { createdAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      }
    ]),
    Issue.aggregate([
      { $match: { resolvedAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$resolvedAt' } },
          count: { $sum: 1 }
        }
      }
    ]),
    Issue.aggregate([
      {
        $match: {
          assignee: { $ne: null },
          status: { $nin: RESOLVED_STATUSES }
        }
      },
      { $group: { _id: '$assignee', openCount: { $sum: 1 } } },
      { $sort: { openCount: -1 } },
      { $limit: 6 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$user._id',
          name: '$user.name',
          role: '$user.role',
          department: '$user.department',
          openCount: 1
        }
      }
    ]),
    Activity.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('actor', 'name email role')
      .populate('issue', 'key title status priority')
      .lean()
  ]);

  const byStatus = fillCounts(ISSUE_STATUSES, statusRows);
  const statusMap = new Map(byStatus.map((item) => [item.key, item.count]));
  const total = byStatus.reduce((sum, item) => sum + item.count, 0);
  const open = statusMap.get('open') || 0;
  const inProgress = (statusMap.get('in_progress') || 0) + (statusMap.get('in_review') || 0);
  const resolved = (statusMap.get('resolved') || 0) + (statusMap.get('closed') || 0);

  const avgMs = resolutionStats?.[0]?.avgMs;
  const avgResolutionHours =
    typeof avgMs === 'number' ? Math.round((avgMs / (1000 * 60 * 60)) * 10) / 10 : null;

  const createdMap = new Map(createdTrendRows.map((r) => [r._id, r.count]));
  const resolvedMap = new Map(resolvedTrendRows.map((r) => [r._id, r.count]));

  const trend = [];
  for (let i = 0; i < 14; i += 1) {
    const day = new Date(fourteenDaysAgo);
    day.setUTCDate(fourteenDaysAgo.getUTCDate() + i);
    const dateKey = day.toISOString().slice(0, 10);
    trend.push({
      date: dateKey,
      created: createdMap.get(dateKey) || 0,
      resolved: resolvedMap.get(dateKey) || 0
    });
  }

  res.status(200).json({
    success: true,
    data: {
      totals: {
        total,
        open,
        inProgress,
        resolved,
        criticalOpen: criticalOpenCount,
        unassigned: unassignedCount,
        avgResolutionHours
      },
      breakdowns: {
        status: byStatus,
        priority: fillCounts(ISSUE_PRIORITIES, priorityRows),
        type: fillCounts(ISSUE_TYPES, typeRows)
      },
      trend,
      workload: workloadRows,
      recentActivities
    }
  });
});

module.exports = { getSummary };
