const express = require('express');
const router = express.Router();
const NodeCache = require('node-cache');

// Cache for automation sessions
const sessionCache = new NodeCache({ stdTTL: 3600 }); // 1 hour

// Automation logic algorithms (protected server-side)
class AutomationEngine {
  constructor() {
    this.delays = {
      min: 2000,
      max: 5000,
      betweenActions: 3000,
      afterError: 10000
    };
  }

  // Smart delay calculation (anti-detection)
  calculateDelay(actionType, consecutiveActions = 0) {
    const baseDelays = {
      follow: { min: 3000, max: 7000 },
      unfollow: { min: 2500, max: 6000 },
      like: { min: 2000, max: 4500 },
      comment: { min: 5000, max: 10000 },
      extract: { min: 1000, max: 2500 }
    };

    const delays = baseDelays[actionType] || { min: 2000, max: 5000 };
    
    // Increase delay based on consecutive actions (anti-spam)
    const multiplier = 1 + (consecutiveActions * 0.1);
    const min = delays.min * multiplier;
    const max = delays.max * multiplier;
    
    // Random delay with normal distribution
    const delay = min + Math.random() * (max - min);
    
    // Add random variance (±20%)
    const variance = delay * 0.2;
    const finalDelay = delay + (Math.random() * variance * 2 - variance);
    
    return Math.round(finalDelay);
  }

  // Calculate optimal batch size based on action type
  calculateBatchSize(actionType, totalItems) {
    const maxBatches = {
      follow: 50,      // Max 50 follows per session
      unfollow: 100,   // Max 100 unfollows per session
      like: 150,       // Max 150 likes per session
      comment: 30,     // Max 30 comments per session
      extract: 1000    // Max 1000 extractions per session
    };

    const limit = maxBatches[actionType] || 50;
    return Math.min(totalItems, limit);
  }

  // Generate action schedule with smart timing
  generateSchedule(actionType, items, options = {}) {
    const batchSize = this.calculateBatchSize(actionType, items.length);
    const schedule = [];
    let currentTime = Date.now();
    
    for (let i = 0; i < Math.min(items.length, batchSize); i++) {
      const delay = this.calculateDelay(actionType, i);
      currentTime += delay;
      
      schedule.push({
        index: i,
        item: items[i],
        scheduledTime: currentTime,
        delay: delay,
        status: 'pending'
      });
    }
    
    return {
      actionType,
      totalItems: items.length,
      batchSize,
      schedule,
      estimatedDuration: currentTime - Date.now(),
      createdAt: Date.now()
    };
  }

  // Validate action safety (rate limiting logic)
  validateActionSafety(actionType, recentActions = []) {
    const limits = {
      follow: { perHour: 50, perDay: 200 },
      unfollow: { perHour: 100, perDay: 400 },
      like: { perHour: 150, perDay: 600 },
      comment: { perHour: 30, perDay: 120 }
    };

    const limit = limits[actionType];
    if (!limit) return { safe: true };

    const now = Date.now();
    const oneHourAgo = now - 3600000;
    const oneDayAgo = now - 86400000;

    const actionsLastHour = recentActions.filter(a => 
      a.type === actionType && a.timestamp > oneHourAgo
    ).length;

    const actionsLastDay = recentActions.filter(a => 
      a.type === actionType && a.timestamp > oneDayAgo
    ).length;

    if (actionsLastHour >= limit.perHour) {
      return {
        safe: false,
        reason: 'HOURLY_LIMIT_REACHED',
        waitTime: 3600000 - (now - recentActions[0].timestamp)
      };
    }

    if (actionsLastDay >= limit.perDay) {
      return {
        safe: false,
        reason: 'DAILY_LIMIT_REACHED',
        waitTime: 86400000 - (now - recentActions[0].timestamp)
      };
    }

    return { safe: true };
  }

  // Filter users based on criteria (server-side filtering logic)
  filterUsers(users, criteria = {}) {
    return users.filter(user => {
      // Filter by account type
      if (criteria.accountType === 'public' && user.is_private) return false;
      if (criteria.accountType === 'private' && !user.is_private) return false;

      // Filter by follower count
      if (criteria.minFollowers && user.follower_count < criteria.minFollowers) return false;
      if (criteria.maxFollowers && user.follower_count > criteria.maxFollowers) return false;

      // Filter by following count
      if (criteria.minFollowing && user.following_count < criteria.minFollowing) return false;
      if (criteria.maxFollowing && user.following_count > criteria.maxFollowing) return false;

      // Filter by post count
      if (criteria.minPosts && user.post_count < criteria.minPosts) return false;
      if (criteria.maxPosts && user.post_count > criteria.maxPosts) return false;

      // Filter verified accounts
      if (criteria.excludeVerified && user.is_verified) return false;

      // Filter by follower/following ratio
      if (criteria.minRatio) {
        const ratio = user.following_count > 0 ? user.follower_count / user.following_count : 0;
        if (ratio < criteria.minRatio) return false;
      }

      return true;
    });
  }

  // Smart comment generator (protected algorithm)
  generateComment(template, userInfo = {}) {
    const variables = {
      '{username}': userInfo.username || '',
      '{name}': userInfo.full_name || userInfo.username || '',
      '{emoji}': this.getRandomEmoji()
    };

    let comment = template;
    for (const [key, value] of Object.entries(variables)) {
      comment = comment.replace(new RegExp(key, 'g'), value);
    }

    return comment;
  }

  getRandomEmoji() {
    const emojis = ['😊', '👍', '❤️', '🔥', '✨', '👏', '💯', '🎉', '😍', '🙌'];
    return emojis[Math.floor(Math.random() * emojis.length)];
  }
}

const engine = new AutomationEngine();

// Create automation session
router.post('/create-session', async (req, res) => {
  try {
    const { actionType, items, options } = req.body;
    
    if (!actionType || !items || !Array.isArray(items)) {
      return res.status(400).json({ error: 'Invalid request parameters' });
    }

    // Validate action safety
    const sessionId = `${req.user.licenseKey}_${actionType}`;
    const recentActions = sessionCache.get(`actions_${sessionId}`) || [];
    const safetyCheck = engine.validateActionSafety(actionType, recentActions);

    if (!safetyCheck.safe) {
      return res.status(429).json({
        error: 'Rate limit reached',
        reason: safetyCheck.reason,
        waitTime: safetyCheck.waitTime
      });
    }

    // Generate schedule
    const schedule = engine.generateSchedule(actionType, items, options);
    
    // Store session
    const session = {
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...schedule,
      status: 'active',
      progress: 0,
      results: []
    };

    sessionCache.set(session.id, session, 3600);

    res.json({
      success: true,
      session: {
        id: session.id,
        actionType: session.actionType,
        totalItems: session.totalItems,
        batchSize: session.batchSize,
        estimatedDuration: session.estimatedDuration
      }
    });
  } catch (error) {
    console.error('Create session error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get next action from schedule
router.post('/next-action', async (req, res) => {
  try {
    const { sessionId } = req.body;
    
    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID required' });
    }

    const session = sessionCache.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found or expired' });
    }

    // Find next pending action
    const nextAction = session.schedule.find(item => item.status === 'pending');
    
    if (!nextAction) {
      return res.json({
        completed: true,
        progress: 100,
        results: session.results
      });
    }

    // Calculate wait time
    const now = Date.now();
    const waitTime = Math.max(0, nextAction.scheduledTime - now);

    res.json({
      completed: false,
      action: {
        index: nextAction.index,
        item: nextAction.item,
        waitTime: waitTime
      },
      progress: Math.round((nextAction.index / session.schedule.length) * 100)
    });
  } catch (error) {
    console.error('Next action error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Update action result
router.post('/update-result', async (req, res) => {
  try {
    const { sessionId, actionIndex, success, error } = req.body;
    
    if (!sessionId || actionIndex === undefined) {
      return res.status(400).json({ error: 'Session ID and action index required' });
    }

    const session = sessionCache.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Update action status
    if (session.schedule[actionIndex]) {
      session.schedule[actionIndex].status = success ? 'completed' : 'failed';
      session.schedule[actionIndex].error = error;
    }

    // Store result
    session.results.push({
      index: actionIndex,
      success,
      error,
      timestamp: Date.now()
    });

    // Update progress
    const completedActions = session.schedule.filter(a => 
      a.status === 'completed' || a.status === 'failed'
    ).length;
    session.progress = Math.round((completedActions / session.schedule.length) * 100);

    // Track action for rate limiting
    const sessionKey = `actions_${req.user.licenseKey}_${session.actionType}`;
    const recentActions = sessionCache.get(sessionKey) || [];
    recentActions.push({
      type: session.actionType,
      timestamp: Date.now(),
      success
    });
    sessionCache.set(sessionKey, recentActions, 86400); // Store for 24 hours

    // Update session
    sessionCache.set(sessionId, session, 3600);

    res.json({ success: true, progress: session.progress });
  } catch (error) {
    console.error('Update result error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Filter users
router.post('/filter-users', async (req, res) => {
  try {
    const { users, criteria } = req.body;
    
    if (!users || !Array.isArray(users)) {
      return res.status(400).json({ error: 'Users array required' });
    }

    const filtered = engine.filterUsers(users, criteria || {});
    
    res.json({
      success: true,
      original: users.length,
      filtered: filtered.length,
      users: filtered
    });
  } catch (error) {
    console.error('Filter users error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Generate comment
router.post('/generate-comment', async (req, res) => {
  try {
    const { template, userInfo } = req.body;
    
    if (!template) {
      return res.status(400).json({ error: 'Comment template required' });
    }

    const comment = engine.generateComment(template, userInfo || {});
    
    res.json({
      success: true,
      comment
    });
  } catch (error) {
    console.error('Generate comment error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get session status
router.post('/session-status', async (req, res) => {
  try {
    const { sessionId } = req.body;
    
    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID required' });
    }

    const session = sessionCache.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const completed = session.schedule.filter(a => a.status === 'completed').length;
    const failed = session.schedule.filter(a => a.status === 'failed').length;
    const pending = session.schedule.filter(a => a.status === 'pending').length;

    res.json({
      success: true,
      status: {
        progress: session.progress,
        completed,
        failed,
        pending,
        total: session.schedule.length
      }
    });
  } catch (error) {
    console.error('Session status error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
