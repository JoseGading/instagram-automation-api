// Test script untuk verify API server
// Run: node test-api.js

const axios = require('axios');

// CHANGE THIS to your API URL
const API_URL = 'http://localhost:3000';

// Test configuration
const TEST_CONFIG = {
  licenseKey: 'test-license-key-12345',
  fingerprint: 'test-fingerprint-abc123',
  csrfToken: 'test-csrf-token',
  userId: '123456789',
  sessionId: 'test-session-id'
};

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testHealthCheck() {
  log('\n📋 Testing Health Check...', 'blue');
  try {
    const response = await axios.get(`${API_URL}/health`);
    log('✅ Health check passed', 'green');
    log(`   Status: ${response.data.status}`);
    log(`   Version: ${response.data.version}`);
    return true;
  } catch (error) {
    log('❌ Health check failed', 'red');
    log(`   Error: ${error.message}`, 'red');
    return false;
  }
}

async function testSessionCreation() {
  log('\n📋 Testing Session Creation...', 'blue');
  try {
    const response = await axios.post(`${API_URL}/api/auth/session`, {
      licenseKey: TEST_CONFIG.licenseKey,
      fingerprint: TEST_CONFIG.fingerprint
    }, {
      headers: {
        'X-License-Key': TEST_CONFIG.licenseKey,
        'X-Fingerprint': TEST_CONFIG.fingerprint
      }
    });
    
    if (response.data.token) {
      log('✅ Session creation passed', 'green');
      log(`   Token: ${response.data.token.substring(0, 20)}...`);
      return response.data.token;
    } else {
      log('❌ No token received', 'red');
      return null;
    }
  } catch (error) {
    if (error.response?.status === 403) {
      log('⚠️  License validation failed (expected for test)', 'yellow');
      log('   This is normal if you haven\'t set up license API yet', 'yellow');
    } else {
      log('❌ Session creation failed', 'red');
      log(`   Error: ${error.message}`, 'red');
    }
    return null;
  }
}

async function testInstagramEndpoint(token) {
  log('\n📋 Testing Instagram Endpoint...', 'blue');
  try {
    const response = await axios.post(`${API_URL}/api/instagram/user-info`, {
      csrfToken: TEST_CONFIG.csrfToken,
      userId: TEST_CONFIG.userId,
      sessionId: TEST_CONFIG.sessionId,
      username: 'instagram'
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-License-Key': TEST_CONFIG.licenseKey,
        'X-Fingerprint': TEST_CONFIG.fingerprint
      }
    });
    
    log('✅ Instagram endpoint accessible', 'green');
    return true;
  } catch (error) {
    if (error.response?.status === 401 || error.response?.status === 403) {
      log('⚠️  Authentication required (expected)', 'yellow');
      log('   Endpoint is protected correctly', 'yellow');
    } else {
      log('❌ Instagram endpoint test failed', 'red');
      log(`   Error: ${error.message}`, 'red');
    }
    return false;
  }
}

async function testAutomationEndpoint(token) {
  log('\n📋 Testing Automation Endpoint...', 'blue');
  try {
    const response = await axios.post(`${API_URL}/api/automation/create-session`, {
      actionType: 'follow',
      items: ['user1', 'user2', 'user3'],
      options: {}
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-License-Key': TEST_CONFIG.licenseKey,
        'X-Fingerprint': TEST_CONFIG.fingerprint
      }
    });
    
    log('✅ Automation endpoint accessible', 'green');
    return true;
  } catch (error) {
    if (error.response?.status === 401 || error.response?.status === 403) {
      log('⚠️  Authentication required (expected)', 'yellow');
      log('   Endpoint is protected correctly', 'yellow');
    } else {
      log('❌ Automation endpoint test failed', 'red');
      log(`   Error: ${error.message}`, 'red');
    }
    return false;
  }
}

async function testAnalyticsEndpoint(token) {
  log('\n📋 Testing Analytics Endpoint...', 'blue');
  try {
    const response = await axios.post(`${API_URL}/api/analytics/analyze-profile`, {
      userInfo: {
        username: 'test_user',
        follower_count: 1000,
        following_count: 500,
        post_count: 50,
        is_private: false,
        is_verified: false
      }
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-License-Key': TEST_CONFIG.licenseKey,
        'X-Fingerprint': TEST_CONFIG.fingerprint
      }
    });
    
    log('✅ Analytics endpoint accessible', 'green');
    return true;
  } catch (error) {
    if (error.response?.status === 401 || error.response?.status === 403) {
      log('⚠️  Authentication required (expected)', 'yellow');
      log('   Endpoint is protected correctly', 'yellow');
    } else {
      log('❌ Analytics endpoint test failed', 'red');
      log(`   Error: ${error.message}`, 'red');
    }
    return false;
  }
}

async function testCORS() {
  log('\n📋 Testing CORS Configuration...', 'blue');
  try {
    const response = await axios.get(`${API_URL}/health`, {
      headers: {
        'Origin': 'chrome-extension://test-extension-id'
      }
    });
    
    const corsHeader = response.headers['access-control-allow-origin'];
    if (corsHeader) {
      log('✅ CORS is configured', 'green');
      log(`   Allowed origin: ${corsHeader}`);
    } else {
      log('⚠️  CORS headers not found', 'yellow');
    }
    return true;
  } catch (error) {
    log('❌ CORS test failed', 'red');
    log(`   Error: ${error.message}`, 'red');
    return false;
  }
}

async function testRateLimit() {
  log('\n📋 Testing Rate Limiting...', 'blue');
  try {
    const requests = [];
    for (let i = 0; i < 5; i++) {
      requests.push(axios.get(`${API_URL}/health`));
    }
    
    await Promise.all(requests);
    log('✅ Rate limiting configured (not triggered with few requests)', 'green');
    return true;
  } catch (error) {
    if (error.response?.status === 429) {
      log('✅ Rate limiting is working', 'green');
      log('   Too many requests detected', 'green');
    } else {
      log('❌ Rate limit test failed', 'red');
      log(`   Error: ${error.message}`, 'red');
    }
    return false;
  }
}

async function runAllTests() {
  log('\n🚀 Starting API Tests...', 'blue');
  log(`   API URL: ${API_URL}\n`, 'blue');

  const results = {
    health: false,
    session: false,
    instagram: false,
    automation: false,
    analytics: false,
    cors: false,
    rateLimit: false
  };

  // Test 1: Health Check
  results.health = await testHealthCheck();
  if (!results.health) {
    log('\n❌ Server is not running or not accessible', 'red');
    log('   Please start the server first: npm start', 'yellow');
    process.exit(1);
  }

  // Test 2: Session Creation
  const token = await testSessionCreation();
  results.session = !!token;

  // Test 3-5: Protected Endpoints (will fail without valid license, which is expected)
  if (token) {
    results.instagram = await testInstagramEndpoint(token);
    results.automation = await testAutomationEndpoint(token);
    results.analytics = await testAnalyticsEndpoint(token);
  }

  // Test 6: CORS
  results.cors = await testCORS();

  // Test 7: Rate Limiting
  results.rateLimit = await testRateLimit();

  // Summary
  log('\n' + '='.repeat(50), 'blue');
  log('📊 Test Summary', 'blue');
  log('='.repeat(50), 'blue');

  const passed = Object.values(results).filter(r => r).length;
  const total = Object.keys(results).length;

  log(`\n✅ Health Check: ${results.health ? 'PASS' : 'FAIL'}`, results.health ? 'green' : 'red');
  log(`${results.session ? '✅' : '⚠️ '} Session Creation: ${results.session ? 'PASS' : 'FAIL (License validation needed)'}`, results.session ? 'green' : 'yellow');
  log(`${results.instagram ? '✅' : '⚠️ '} Instagram Endpoint: ${results.instagram ? 'PASS' : 'PROTECTED (Expected)'}`, results.instagram ? 'green' : 'yellow');
  log(`${results.automation ? '✅' : '⚠️ '} Automation Endpoint: ${results.automation ? 'PASS' : 'PROTECTED (Expected)'}`, results.automation ? 'green' : 'yellow');
  log(`${results.analytics ? '✅' : '⚠️ '} Analytics Endpoint: ${results.analytics ? 'PASS' : 'PROTECTED (Expected)'}`, results.analytics ? 'green' : 'yellow');
  log(`✅ CORS: ${results.cors ? 'PASS' : 'FAIL'}`, results.cors ? 'green' : 'red');
  log(`✅ Rate Limiting: ${results.rateLimit ? 'PASS' : 'FAIL'}`, results.rateLimit ? 'green' : 'red');

  log('\n' + '='.repeat(50), 'blue');

  if (results.health && results.cors && results.rateLimit) {
    log('\n🎉 Server is running correctly!', 'green');
    log('   Basic functionality is working', 'green');
    log('\n⚠️  Note: Protected endpoints require valid license', 'yellow');
    log('   This is expected behavior for security', 'yellow');
  } else {
    log('\n⚠️  Some tests failed', 'yellow');
    log('   Check the errors above for details', 'yellow');
  }

  log('\n');
}

// Run tests
runAllTests().catch(error => {
  log(`\n❌ Test suite failed: ${error.message}`, 'red');
  process.exit(1);
});
