require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto-js');
const jwt = require('jsonwebtoken');
const NodeCache = require('node-cache');
const { v4: uuidv4 } = require('uuid');

const app = express();
const cache = new NodeCache({ stdTTL: 600 }); // 10 minutes cache

// Security middleware
app.use(helmet());
app.use(express.json({ limit: '10mb' }));

// CORS configuration
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];
app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// Encryption/Decryption helpers
function encrypt(text) {
  return crypto.AES.encrypt(text, process.env.ENCRYPTION_KEY).toString();
}

function decrypt(ciphertext) {
  const bytes = crypto.AES.decrypt(ciphertext, process.env.ENCRYPTION_KEY);
  return bytes.toString(crypto.enc.Utf8);
}

// JWT middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// License validation middleware
async function validateLicense(req, res, next) {
  const licenseKey = req.headers['x-license-key'];
  const fingerprint = req.headers['x-fingerprint'];

  if (!licenseKey || !fingerprint) {
    return res.status(401).json({ error: 'License key and fingerprint required' });
  }

  // Check cache first
  const cacheKey = `license:${licenseKey}:${fingerprint}`;
  const cachedResult = cache.get(cacheKey);
  
  if (cachedResult) {
    req.license = cachedResult;
    return next();
  }

  // Validate with license API
  try {
    const axios = require('axios');
    const response = await axios.post(`${process.env.LICENSE_API_URL}/validate/`, {
      license_key: licenseKey,
      fingerprint: fingerprint,
      ip: req.ip,
      user_agent: req.headers['user-agent'],
      timestamp: Date.now()
    });

    if (response.data.valid) {
      cache.set(cacheKey, response.data, 3600); // Cache for 1 hour
      req.license = response.data;
      next();
    } else {
      res.status(403).json({ error: 'Invalid license', details: response.data.error });
    }
  } catch (error) {
    console.error('License validation error:', error.message);
    res.status(500).json({ error: 'License validation failed' });
  }
}

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: Date.now(),
    version: '1.0.0'
  });
});

// Generate session token
app.post('/api/auth/session', validateLicense, (req, res) => {
  const { licenseKey, fingerprint } = req.body;
  
  const sessionToken = jwt.sign(
    { 
      licenseKey, 
      fingerprint,
      sessionId: uuidv4(),
      timestamp: Date.now()
    },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.json({ 
    success: true, 
    token: sessionToken,
    expiresIn: 86400 // 24 hours in seconds
  });
});

// Import route handlers
const instagramRoutes = require('./routes/instagram');
const automationRoutes = require('./routes/automation');
const analyticsRoutes = require('./routes/analytics');

// Use routes
app.use('/api/instagram', authenticateToken, validateLicense, instagramRoutes);
app.use('/api/automation', authenticateToken, validateLicense, automationRoutes);
app.use('/api/analytics', authenticateToken, validateLicense, analyticsRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    timestamp: Date.now()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Instagram Automation API Server running on port ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔒 Security: Enabled`);
  console.log(`⏰ Started at: ${new Date().toISOString()}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});
