const { env } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Issue = require('../models/Issue');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const Counter = require('../models/Counter');

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'BugTrack!2026';

const daysAgo = (days, hours = 10) => {
  const d = new Date();
  d.setUTCHours(hours, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - days);
  return d;
};

async function runSeed() {
  if (env.isProduction && !process.env.SEED_DEMO_PASSWORD) {
    throw new Error('Refusing to seed with default password in production. Set SEED_DEMO_PASSWORD.');
  }

  if (!env.mongoUri) {
    throw new Error('MONGO_URI is required to run the seed script.');
  }

  await connectDB(env.mongoUri);

  const userSeeds = [
    {
      name: 'Maya Patel',
      email: 'admin@bugtrack.dev',
      role: 'admin',
      department: 'Platform Engineering',
      jobTitle: 'VP of Engineering'
    },
    {
      name: 'Daniel Kim',
      email: 'manager@bugtrack.dev',
      role: 'manager',
      department: 'Core Product',
      jobTitle: 'Engineering Manager'
    },
    {
      name: 'Riya Sharma',
      email: 'developer@bugtrack.dev',
      role: 'developer',
      department: 'Backend Systems',
      jobTitle: 'Senior Backend Engineer'
    },
    {
      name: 'Lucas Meyer',
      email: 'lucas@bugtrack.dev',
      role: 'developer',
      department: 'Frontend Experience',
      jobTitle: 'Staff Frontend Engineer'
    },
    {
      name: 'Elena Brooks',
      email: 'reporter@bugtrack.dev',
      role: 'reporter',
      department: 'QA & Reliability',
      jobTitle: 'QA Lead'
    }
  ];

  const usersByEmail = new Map();
  for (const data of userSeeds) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      user = await User.create({
        ...data,
        passwordHash: DEMO_PASSWORD,
        lastLoginAt: daysAgo(1)
      });
      console.log(`Created user: ${user.email} (${user.role})`);
    } else {
      console.log(`Skipped existing user: ${user.email}`);
    }
    usersByEmail.set(user.email, user);
  }

  const existingIssues = await Issue.countDocuments();
  if (existingIssues > 0) {
    console.log(`Skipping issues (${existingIssues} already in database).`);
    await disconnectDB();
    return;
  }

  const admin = usersByEmail.get('admin@bugtrack.dev');
  const manager = usersByEmail.get('manager@bugtrack.dev');
  const dev1 = usersByEmail.get('developer@bugtrack.dev');
  const dev2 = usersByEmail.get('lucas@bugtrack.dev');
  const reporter = usersByEmail.get('reporter@bugtrack.dev');

  const issueSeeds = [
    {
      title: 'Checkout API returns 502 during peak flash-sale traffic',
      description:
        'Upstream payment gateway retries exhausted the Node.js HTTP agent pool under 1,200 req/s, causing intermittent 502 Bad Gateway responses for EU customers. Circuit breaker and backoff policy are required.',
      type: 'incident',
      priority: 'critical',
      status: 'in_progress',
      severity: 'sev1',
      environment: 'production',
      labels: ['payments', 'gateway', 'outage'],
      reporter: reporter._id,
      assignee: dev1._id,
      createdAt: daysAgo(0, 6),
      dueDate: daysAgo(-1)
    },
    {
      title: 'OAuth callback fails when state cookie exceeds browser SameSite rules',
      description:
        'Safari 18 users attempting SSO login receive an invalid_state error on the redirect callback when returning from the identity provider. Verify cookie attributes and fallback session storage.',
      type: 'bug',
      priority: 'high',
      status: 'in_review',
      severity: 'sev2',
      environment: 'production',
      labels: ['auth', 'safari', 'sso'],
      reporter: manager._id,
      assignee: dev2._id,
      createdAt: daysAgo(2, 11),
      dueDate: daysAgo(-2)
    },
    {
      title: 'Database connection spike after nightly analytics cron job',
      description:
        'Aggregation batch opens parallel cursors without respecting maxPoolSize, briefly pushing Atlas CPU above 92% between 02:00 and 02:18 UTC. Add cursor batching and read-preference secondary.',
      type: 'incident',
      priority: 'high',
      status: 'open',
      severity: 'sev2',
      environment: 'production',
      labels: ['mongodb', 'performance', 'cron'],
      reporter: admin._id,
      assignee: dev1._id,
      createdAt: daysAgo(3, 8),
      dueDate: daysAgo(-3)
    },
    {
      title: 'Export CSV action omits timezone offset on timestamp columns',
      description:
        'Audit log CSV downloads format createdAt values in local browser time without appending UTC/ISO offset, confusing compliance reviewers across regions.',
      type: 'bug',
      priority: 'medium',
      status: 'open',
      severity: null,
      environment: 'production',
      labels: ['export', 'compliance', 'ui'],
      reporter: reporter._id,
      assignee: null,
      createdAt: daysAgo(4, 14),
      dueDate: daysAgo(-7)
    },
    {
      title: 'Add keyboard shortcut palette for rapid issue triage',
      description:
        'Allow engineers to press Cmd+K to jump between issues, switch views, or filter unassigned critical bugs without touching the mouse.',
      type: 'enhancement',
      priority: 'low',
      status: 'open',
      severity: null,
      environment: 'development',
      labels: ['ux', 'accessibility'],
      reporter: manager._id,
      assignee: dev2._id,
      createdAt: daysAgo(5, 15),
      dueDate: daysAgo(-14)
    },
    {
      title: 'Webhook retry worker drops payloads after malformed JSON header',
      description:
        'Downstream partners sending a non-standard Content-Type header cause the parser to throw before dead-letter queueing. Wrap parser errors and route failed events to DLQ for replay.',
      type: 'bug',
      priority: 'critical',
      status: 'open',
      severity: 'sev1',
      environment: 'production',
      labels: ['webhooks', 'queue', 'reliability'],
      reporter: reporter._id,
      assignee: null,
      createdAt: daysAgo(1, 9),
      dueDate: daysAgo(-1)
    },
    {
      title: 'Upgrade Express rate limiter store to Redis cluster in staging',
      description:
        'In-memory rate limiting resets on container restarts and drifts across replicas. Provision shared Redis store configuration for consistent quotas.',
      type: 'task',
      priority: 'medium',
      status: 'in_progress',
      severity: null,
      environment: 'staging',
      labels: ['security', 'infra', 'redis'],
      reporter: admin._id,
      assignee: dev1._id,
      createdAt: daysAgo(6, 10),
      dueDate: daysAgo(-5)
    },
    {
      title: 'Mobile sidebar overlay traps scroll after route navigation',
      description:
        'On viewports narrower than 768px, tapping a navigation link closes the drawer but leaves overflow-hidden on document.body until refresh.',
      type: 'bug',
      priority: 'medium',
      status: 'resolved',
      severity: 'sev3',
      environment: 'staging',
      labels: ['mobile', 'css'],
      reporter: reporter._id,
      assignee: dev2._id,
      createdAt: daysAgo(8, 12),
      resolvedAt: daysAgo(5, 16)
    },
    {
      title: 'Password reset token remained valid after successful update',
      description:
        'Security audit flagged that reset tokens expired by TTL rather than being invalidated immediately on use. Updated token controller to clear resetTokenHash atomically.',
      type: 'incident',
      priority: 'critical',
      status: 'resolved',
      severity: 'sev1',
      environment: 'production',
      labels: ['security', 'auth'],
      reporter: admin._id,
      assignee: dev1._id,
      createdAt: daysAgo(10, 9),
      resolvedAt: daysAgo(9, 17)
    },
    {
      title: 'Dashboard SLA chart tooltip flickers on fast mouse movement',
      description:
        'Re-rendering tooltip coordinates on every mousemove without pointer-events-none caused rapid flicker on Safari and Chrome.',
      type: 'bug',
      priority: 'low',
      status: 'closed',
      severity: 'sev4',
      environment: 'production',
      labels: ['charts', 'ui'],
      reporter: manager._id,
      assignee: dev2._id,
      createdAt: daysAgo(11, 13),
      resolvedAt: daysAgo(8, 11)
    },
    {
      title: 'Document incident escalation runbook for on-call rotation',
      description:
        'Create clear SEV-1 and SEV-2 escalation checklists, Slack channels, and rollback verification commands in the engineering handbook.',
      type: 'task',
      priority: 'medium',
      status: 'resolved',
      severity: null,
      environment: 'other',
      labels: ['docs', 'on-call'],
      reporter: manager._id,
      assignee: manager._id,
      createdAt: daysAgo(12, 10),
      resolvedAt: daysAgo(6, 15)
    },
    {
      title: 'Add automated regression checks for pagination boundary limits',
      description:
        'Verify API clamps limit > 100 and gracefully returns empty arrays when page exceeds totalPages without throwing server errors.',
      type: 'task',
      priority: 'high',
      status: 'resolved',
      severity: null,
      environment: 'development',
      labels: ['testing', 'api'],
      reporter: reporter._id,
      assignee: dev1._id,
      createdAt: daysAgo(9, 11),
      resolvedAt: daysAgo(4, 14)
    },
    {
      title: 'Notification email digests display duplicate issue summaries',
      description:
        'When an issue receives both a status change and priority update inside the same digest window, it appears twice in the morning email template.',
      type: 'bug',
      priority: 'medium',
      status: 'in_review',
      severity: 'sev3',
      environment: 'staging',
      labels: ['notifications', 'email'],
      reporter: reporter._id,
      assignee: dev2._id,
      createdAt: daysAgo(7, 16),
      dueDate: daysAgo(-4)
    },
    {
      title: 'Support dark mode toggle synchronized with OS preference',
      description:
        'Teams working late-night incident bridges requested a low-glare workspace theme that persists across sessions.',
      type: 'enhancement',
      priority: 'low',
      status: 'closed',
      severity: null,
      environment: 'development',
      labels: ['ux', 'theme'],
      reporter: dev2._id,
      assignee: dev2._id,
      createdAt: daysAgo(13, 12),
      resolvedAt: daysAgo(7, 18)
    }
  ];

  const createdIssues = [];
  for (const data of issueSeeds) {
    const seq = await Counter.getNextSequence('issue');
    const key = `BT-${seq}`;
    const doc = new Issue({ ...data, key });
    await doc.save({ timestamps: false });

    if (data.createdAt) {
      await Issue.collection.updateOne(
        { _id: doc._id },
        {
          $set: {
            createdAt: data.createdAt,
            updatedAt: data.resolvedAt || data.createdAt,
            resolvedAt: data.resolvedAt || null
          }
        }
      );
    }

    const reporterDoc = [...usersByEmail.values()].find((u) => u._id.equals(data.reporter));
    await Activity.create({
      issue: doc._id,
      actor: data.reporter,
      action: 'issue_created',
      summary: `${reporterDoc.name} created ${key}: ${data.title}`,
      metadata: { issueKey: key, type: data.type, priority: data.priority },
      createdAt: data.createdAt
    });

    if (data.assignee) {
      const assigneeDoc = [...usersByEmail.values()].find((u) => u._id.equals(data.assignee));
      await Activity.create({
        issue: doc._id,
        actor: manager._id,
        action: 'issue_assigned',
        summary: `${manager.name} assigned ${key} to ${assigneeDoc.name}`,
        metadata: { issueKey: key, field: 'assignee', from: null, to: assigneeDoc.name },
        createdAt: new Date(data.createdAt.getTime() + 15 * 60 * 1000)
      });
    }

    if (data.resolvedAt) {
      await Activity.create({
        issue: doc._id,
        actor: data.assignee || admin._id,
        action: 'status_changed',
        summary: `Status of ${key} changed to ${data.status}`,
        metadata: { issueKey: key, field: 'status', from: 'in_progress', to: data.status },
        createdAt: data.resolvedAt
      });
    }

    createdIssues.push(doc);
  }

  const commentSeeds = [
    {
      issue: createdIssues[0],
      author: dev1,
      body: 'Confirmed via Prometheus metrics: socket pool saturation started at 05:54 UTC. Rolling out increased keep-alive timeouts and retry jitter in staging first.'
    },
    {
      issue: createdIssues[0],
      author: manager,
      body: 'Thanks Riya. Keep the status page updated every 20 minutes until error rate drops below 0.5%.'
    },
    {
      issue: createdIssues[1],
      author: dev2,
      body: 'PR #412 switches the OAuth state parameter to a signed, short-lived server cookie with SameSite=Lax. Ready for Safari QA verification.'
    },
    {
      issue: createdIssues[2],
      author: admin,
      body: 'Please throttle batch size to 250 documents per tick and route the reporting aggregation to a secondary replica.'
    },
    {
      issue: createdIssues[5],
      author: reporter,
      body: 'Captured two failing webhook payloads in staging logs and attached reproduction steps to the runbook.'
    }
  ];

  for (const item of commentSeeds) {
    const comment = await Comment.create({
      issue: item.issue._id,
      author: item.author._id,
      body: item.body
    });
    await Issue.findByIdAndUpdate(item.issue._id, { $inc: { commentCount: 1 } });
    await Activity.create({
      issue: item.issue._id,
      actor: item.author._id,
      action: 'comment_added',
      summary: `${item.author.name} commented on ${item.issue.key}`,
      metadata: { issueKey: item.issue.key, commentId: comment._id.toString() }
    });
  }

  console.log(`Seeded ${createdIssues.length} issues and ${commentSeeds.length} comments.`);
  console.log('Demo password:', process.env.SEED_DEMO_PASSWORD ? '(from env)' : DEMO_PASSWORD);
  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
