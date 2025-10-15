const express = require('express');
const router = express.Router();
const axios = require('axios');
const crypto = require('crypto-js');

// Instagram API helper class (server-side)
class InstagramAPIServer {
  constructor(csrfToken, userId, sessionId, userAgent) {
    this.csrfToken = csrfToken;
    this.userId = userId;
    this.sessionId = sessionId;
    this.userAgent = userAgent;
    this.appId = process.env.IG_APP_ID || '936619743392459';
  }

  getHeaders() {
    return {
      'X-CSRFToken': this.csrfToken,
      'X-Requested-With': 'XMLHttpRequest',
      'X-IG-App-ID': this.appId,
      'User-Agent': this.userAgent,
      'Cookie': `csrftoken=${this.csrfToken}; sessionid=${this.sessionId};`,
      'Content-Type': 'application/x-www-form-urlencoded'
    };
  }

  async makeRequest(url, method = 'GET', data = null) {
    const config = {
      method,
      url,
      headers: this.getHeaders(),
      timeout: 30000
    };

    if (data && method === 'POST') {
      config.data = new URLSearchParams(data).toString();
    }

    try {
      const response = await axios(config);
      return response.data;
    } catch (error) {
      throw new Error(`Instagram API error: ${error.message}`);
    }
  }

  async getUserInfo(username) {
    const url = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${username}`;
    const data = await this.makeRequest(url);
    
    if (data.data && data.data.user) {
      return {
        success: true,
        user: {
          id: data.data.user.id,
          username: data.data.user.username,
          full_name: data.data.user.full_name,
          is_private: data.data.user.is_private,
          is_verified: data.data.user.is_verified,
          profile_pic_url: data.data.user.profile_pic_url,
          follower_count: data.data.user.edge_followed_by?.count || 0,
          following_count: data.data.user.edge_follow?.count || 0,
          post_count: data.data.user.edge_owner_to_timeline_media?.count || 0
        }
      };
    }
    
    throw new Error('User not found');
  }

  async followUser(username) {
    const userInfo = await this.getUserInfo(username);
    if (!userInfo.success) {
      throw new Error('User not found');
    }

    const userId = userInfo.user.id;
    const url = `https://www.instagram.com/api/v1/friendships/create/${userId}/`;
    const response = await this.makeRequest(url, 'POST', {});
    
    return {
      success: response.status === 'ok',
      username: username,
      userId: userId
    };
  }

  async unfollowUser(username) {
    const userInfo = await this.getUserInfo(username);
    if (!userInfo.success) {
      throw new Error('User not found');
    }

    const userId = userInfo.user.id;
    const url = `https://www.instagram.com/api/v1/friendships/destroy/${userId}/`;
    const response = await this.makeRequest(url, 'POST', {});
    
    return {
      success: response.status === 'ok',
      username: username,
      userId: userId
    };
  }

  async likePost(mediaId) {
    const url = `https://www.instagram.com/api/v1/web/likes/${mediaId}/like/`;
    const response = await this.makeRequest(url, 'POST', {});
    
    return {
      success: response.status === 'ok',
      mediaId: mediaId
    };
  }

  async unlikePost(mediaId) {
    const url = `https://www.instagram.com/api/v1/web/likes/${mediaId}/unlike/`;
    const response = await this.makeRequest(url, 'POST', {});
    
    return {
      success: response.status === 'ok',
      mediaId: mediaId
    };
  }

  async commentPost(mediaId, commentText) {
    const url = `https://www.instagram.com/api/v1/web/comments/${mediaId}/add/`;
    const response = await this.makeRequest(url, 'POST', {
      comment_text: commentText
    });
    
    return {
      success: response.status === 'ok',
      mediaId: mediaId,
      commentId: response.id
    };
  }

  async getFollowers(userId, count = 50) {
    const url = `https://www.instagram.com/api/v1/friendships/${userId}/followers/?count=${count}`;
    const response = await this.makeRequest(url);
    
    return {
      success: true,
      users: response.users || []
    };
  }

  async getFollowing(userId, count = 50) {
    const url = `https://www.instagram.com/api/v1/friendships/${userId}/following/?count=${count}`;
    const response = await this.makeRequest(url);
    
    return {
      success: true,
      users: response.users || []
    };
  }

  async getUserPosts(userId, count = 12) {
    const url = `https://www.instagram.com/api/v1/feed/user/${userId}/?count=${count}`;
    const response = await this.makeRequest(url);
    
    return {
      success: true,
      posts: response.items || []
    };
  }
}

// Validate Instagram credentials
function validateCredentials(req) {
  const { csrfToken, userId, sessionId } = req.body;
  
  if (!csrfToken || !userId || !sessionId) {
    throw new Error('Missing Instagram credentials');
  }
  
  return { csrfToken, userId, sessionId };
}

// Get user info
router.post('/user-info', async (req, res) => {
  try {
    const { csrfToken, userId, sessionId } = validateCredentials(req);
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({ error: 'Username required' });
    }

    const api = new InstagramAPIServer(csrfToken, userId, sessionId, req.headers['user-agent']);
    const result = await api.getUserInfo(username);
    
    res.json(result);
  } catch (error) {
    console.error('User info error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Follow user
router.post('/follow', async (req, res) => {
  try {
    const { csrfToken, userId, sessionId } = validateCredentials(req);
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({ error: 'Username required' });
    }

    const api = new InstagramAPIServer(csrfToken, userId, sessionId, req.headers['user-agent']);
    const result = await api.followUser(username);
    
    res.json(result);
  } catch (error) {
    console.error('Follow error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Unfollow user
router.post('/unfollow', async (req, res) => {
  try {
    const { csrfToken, userId, sessionId } = validateCredentials(req);
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({ error: 'Username required' });
    }

    const api = new InstagramAPIServer(csrfToken, userId, sessionId, req.headers['user-agent']);
    const result = await api.unfollowUser(username);
    
    res.json(result);
  } catch (error) {
    console.error('Unfollow error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Like post
router.post('/like', async (req, res) => {
  try {
    const { csrfToken, userId, sessionId } = validateCredentials(req);
    const { mediaId } = req.body;
    
    if (!mediaId) {
      return res.status(400).json({ error: 'Media ID required' });
    }

    const api = new InstagramAPIServer(csrfToken, userId, sessionId, req.headers['user-agent']);
    const result = await api.likePost(mediaId);
    
    res.json(result);
  } catch (error) {
    console.error('Like error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Unlike post
router.post('/unlike', async (req, res) => {
  try {
    const { csrfToken, userId, sessionId } = validateCredentials(req);
    const { mediaId } = req.body;
    
    if (!mediaId) {
      return res.status(400).json({ error: 'Media ID required' });
    }

    const api = new InstagramAPIServer(csrfToken, userId, sessionId, req.headers['user-agent']);
    const result = await api.unlikePost(mediaId);
    
    res.json(result);
  } catch (error) {
    console.error('Unlike error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Comment on post
router.post('/comment', async (req, res) => {
  try {
    const { csrfToken, userId, sessionId } = validateCredentials(req);
    const { mediaId, commentText } = req.body;
    
    if (!mediaId || !commentText) {
      return res.status(400).json({ error: 'Media ID and comment text required' });
    }

    const api = new InstagramAPIServer(csrfToken, userId, sessionId, req.headers['user-agent']);
    const result = await api.commentPost(mediaId, commentText);
    
    res.json(result);
  } catch (error) {
    console.error('Comment error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get followers
router.post('/followers', async (req, res) => {
  try {
    const { csrfToken, userId, sessionId } = validateCredentials(req);
    const { targetUserId, count } = req.body;
    
    if (!targetUserId) {
      return res.status(400).json({ error: 'Target user ID required' });
    }

    const api = new InstagramAPIServer(csrfToken, userId, sessionId, req.headers['user-agent']);
    const result = await api.getFollowers(targetUserId, count || 50);
    
    res.json(result);
  } catch (error) {
    console.error('Get followers error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get following
router.post('/following', async (req, res) => {
  try {
    const { csrfToken, userId, sessionId } = validateCredentials(req);
    const { targetUserId, count } = req.body;
    
    if (!targetUserId) {
      return res.status(400).json({ error: 'Target user ID required' });
    }

    const api = new InstagramAPIServer(csrfToken, userId, sessionId, req.headers['user-agent']);
    const result = await api.getFollowing(targetUserId, count || 50);
    
    res.json(result);
  } catch (error) {
    console.error('Get following error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get user posts
router.post('/posts', async (req, res) => {
  try {
    const { csrfToken, userId, sessionId } = validateCredentials(req);
    const { targetUserId, count } = req.body;
    
    if (!targetUserId) {
      return res.status(400).json({ error: 'Target user ID required' });
    }

    const api = new InstagramAPIServer(csrfToken, userId, sessionId, req.headers['user-agent']);
    const result = await api.getUserPosts(targetUserId, count || 12);
    
    res.json(result);
  } catch (error) {
    console.error('Get posts error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
