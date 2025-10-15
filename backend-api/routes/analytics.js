const express = require('express');
const router = express.Router();
const NodeCache = require('node-cache');

const analyticsCache = new NodeCache({ stdTTL: 86400 }); // 24 hours

// Analytics engine (protected server-side)
class AnalyticsEngine {
  constructor() {
    this.metrics = {};
  }

  // Calculate engagement rate
  calculateEngagementRate(likes, comments, followers) {
    if (followers === 0) return 0;
    return ((likes + comments) / followers) * 100;
  }

  // Analyze user profile
  analyzeProfile(userInfo) {
    const { follower_count, following_count, post_count, is_private, is_verified } = userInfo;
    
    const followerFollowingRatio = following_count > 0 ? follower_count / following_count : 0;
    const postsPerFollower = follower_count > 0 ? post_count / follower_count : 0;
    
    // Calculate profile score (0-100)
    let score = 50; // Base score
    
    // Follower/Following ratio scoring
    if (followerFollowingRatio > 2) score += 20;
    else if (followerFollowingRatio > 1) score += 10;
    else if (followerFollowingRatio < 0.5) score -= 10;
    
    // Post count scoring
    if (post_count > 100) score += 10;
    else if (post_count > 50) score += 5;
    else if (post_count < 10) score -= 10;
    
    // Verified account bonus
    if (is_verified) score += 15;
    
    // Private account penalty
    if (is_private) score -= 5;
    
    // Follower count scoring
    if (follower_count > 10000) score += 10;
    else if (follower_count > 1000) score += 5;
    else if (follower_count < 100) score -= 5;
    
    score = Math.max(0, Math.min(100, score));
    
    return {
      score,
      followerFollowingRatio,
      postsPerFollower,
      category: this.categorizeProfile(score),
      insights: this.generateInsights(userInfo, score)
    };
  }

  categorizeProfile(score) {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Average';
    if (score >= 20) return 'Below Average';
    return 'Poor';
  }

  generateInsights(userInfo, score) {
    const insights = [];
    const { follower_count, following_count, post_count, is_verified, is_private } = userInfo;
    
    const ratio = following_count > 0 ? follower_count / following_count : 0;
    
    if (ratio > 2) {
      insights.push('Strong follower/following ratio - likely an influencer');
    } else if (ratio < 0.5) {
      insights.push('Low follower/following ratio - may be a new or inactive account');
    }
    
    if (post_count > 100) {
      insights.push('Very active account with many posts');
    } else if (post_count < 10) {
      insights.push('Low post count - may be inactive or new');
    }
    
    if (is_verified) {
      insights.push('Verified account - high credibility');
    }
    
    if (is_private) {
      insights.push('Private account - limited visibility');
    }
    
    if (follower_count > 10000) {
      insights.push('Large following - potential influencer or brand');
    }
    
    return insights;
  }

  // Analyze automation results
  analyzeResults(results) {
    const total = results.length;
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    const successRate = total > 0 ? (successful / total) * 100 : 0;
    
    // Group errors
    const errors = {};
    results.filter(r => !r.success && r.error).forEach(r => {
      errors[r.error] = (errors[r.error] || 0) + 1;
    });
    
    // Calculate average time
    const times = results.map(r => r.duration || 0).filter(t => t > 0);
    const avgTime = times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0;
    
    return {
      total,
      successful,
      failed,
      successRate: successRate.toFixed(2),
      errors,
      avgTime: Math.round(avgTime),
      performance: this.categorizePerformance(successRate)
    };
  }

  categorizePerformance(successRate) {
    if (successRate >= 90) return 'Excellent';
    if (successRate >= 75) return 'Good';
    if (successRate >= 50) return 'Average';
    if (successRate >= 25) return 'Poor';
    return 'Critical';
  }

  // Generate recommendations
  generateRecommendations(analytics) {
    const recommendations = [];
    
    if (analytics.successRate < 75) {
      recommendations.push({
        type: 'warning',
        message: 'Success rate is below optimal. Consider increasing delays between actions.',
        priority: 'high'
      });
    }
    
    if (analytics.avgTime > 10000) {
      recommendations.push({
        type: 'info',
        message: 'Average action time is high. Check your internet connection.',
        priority: 'medium'
      });
    }
    
    const errorCount = Object.keys(analytics.errors).length;
    if (errorCount > 5) {
      recommendations.push({
        type: 'warning',
        message: 'Multiple error types detected. Review error logs for patterns.',
        priority: 'high'
      });
    }
    
    if (analytics.successRate >= 90) {
      recommendations.push({
        type: 'success',
        message: 'Excellent performance! Your automation is running smoothly.',
        priority: 'low'
      });
    }
    
    return recommendations;
  }
}

const engine = new AnalyticsEngine();

// Analyze user profile
router.post('/analyze-profile', async (req, res) => {
  try {
    const { userInfo } = req.body;
    
    if (!userInfo) {
      return res.status(400).json({ error: 'User info required' });
    }

    const analysis = engine.analyzeProfile(userInfo);
    
    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    console.error('Analyze profile error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Analyze automation results
router.post('/analyze-results', async (req, res) => {
  try {
    const { results } = req.body;
    
    if (!results || !Array.isArray(results)) {
      return res.status(400).json({ error: 'Results array required' });
    }

    const analysis = engine.analyzeResults(results);
    const recommendations = engine.generateRecommendations(analysis);
    
    res.json({
      success: true,
      analysis,
      recommendations
    });
  } catch (error) {
    console.error('Analyze results error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Store analytics data
router.post('/store', async (req, res) => {
  try {
    const { sessionId, data } = req.body;
    
    if (!sessionId || !data) {
      return res.status(400).json({ error: 'Session ID and data required' });
    }

    const key = `analytics_${req.user.licenseKey}_${sessionId}`;
    analyticsCache.set(key, {
      ...data,
      timestamp: Date.now()
    }, 86400);

    res.json({ success: true });
  } catch (error) {
    console.error('Store analytics error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get analytics data
router.post('/get', async (req, res) => {
  try {
    const { sessionId } = req.body;
    
    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID required' });
    }

    const key = `analytics_${req.user.licenseKey}_${sessionId}`;
    const data = analyticsCache.get(key);

    if (!data) {
      return res.status(404).json({ error: 'Analytics data not found' });
    }

    res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Get analytics error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get user statistics
router.get('/stats', async (req, res) => {
  try {
    const userKey = req.user.licenseKey;
    const keys = analyticsCache.keys().filter(k => k.includes(userKey));
    
    const allData = keys.map(k => analyticsCache.get(k)).filter(Boolean);
    
    const stats = {
      totalSessions: allData.length,
      totalActions: allData.reduce((sum, d) => sum + (d.total || 0), 0),
      successfulActions: allData.reduce((sum, d) => sum + (d.successful || 0), 0),
      failedActions: allData.reduce((sum, d) => sum + (d.failed || 0), 0),
      avgSuccessRate: allData.length > 0 
        ? (allData.reduce((sum, d) => sum + parseFloat(d.successRate || 0), 0) / allData.length).toFixed(2)
        : 0
    };

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Get stats error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
