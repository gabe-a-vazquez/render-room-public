/**
 * Debug CJ Authentication Issues
 * This script tests different API endpoints and parameters to identify the issue
 */

import fetch from 'node-fetch';

// Your credentials
const DEVELOPER_KEY = "YOUR_DEVELOPER_KEY_HERE";
const WEBSITE_ID = "101547053";

console.log('🔍 Debugging CJ API Authentication');
console.log('=====================================');
console.log(`📋 Website ID: ${WEBSITE_ID}`);
console.log(`🔑 Developer Key: ${DEVELOPER_KEY.substring(0, 10)}...`);
console.log('');

// Test 1: Try different API endpoints
async function testEndpoint(endpoint, params = {}) {
  const queryString = new URLSearchParams(params).toString();
  const url = `${endpoint}?${queryString}`;

  console.log(`🧪 Testing: ${endpoint}`);
  console.log(`📍 URL: ${url}`);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${DEVELOPER_KEY}`,
        'Accept': 'application/xml',
        'User-Agent': 'Mozilla/5.0 (compatible; CJ-Debug/1.0)'
      }
    });

    const responseText = await response.text();

    console.log(`📊 Status: ${response.status} ${response.statusText}`);
    console.log(`📄 Response: ${responseText.substring(0, 200)}...`);
    console.log('---');

    return { status: response.status, text: responseText };

  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
    console.log('---');
    return { error: error.message };
  }
}

// Test different endpoints and parameters
async function runDebugTests() {
  console.log('🔬 Running diagnostic tests...\n');

  // Test 1: Basic Link Search with minimal params
  await testEndpoint('https://link-search.api.cj.com/v2/link-search', {
    'website-id': WEBSITE_ID,
    'keywords': 'furniture'
  });

  await delay(1000);

  // Test 2: Link Search with advertiser-ids=joined
  await testEndpoint('https://link-search.api.cj.com/v2/link-search', {
    'website-id': WEBSITE_ID,
    'keywords': 'furniture',
    'advertiser-ids': 'joined'
  });

  await delay(1000);

  // Test 3: Try Advertiser Lookup (different endpoint)
  await testEndpoint('https://advertiser-lookup.api.cj.com/v3/advertiser-lookup', {
    'website-id': WEBSITE_ID,
    'advertiser-ids': 'joined'
  });

  await delay(1000);

  // Test 4: Try Commission Detail (another endpoint)
  await testEndpoint('https://commission-detail.api.cj.com/v3/commissions', {
    'website-id': WEBSITE_ID,
    'date-type': 'posting',
    'start-date': '2025-01-01',
    'end-date': '2025-01-31'
  });

  console.log('🎯 Debug tests completed!');
  console.log('\n💡 Solutions to try:');
  console.log('1. Check if API access is enabled in your CJ account');
  console.log('2. Verify your website status is "Live" (not just approved)');
  console.log('3. Generate a new Developer Key');
  console.log('4. Contact CJ Support if issue persists');
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  if (DEVELOPER_KEY === "YOUR_DEVELOPER_KEY_HERE") {
    console.log('❌ Please update DEVELOPER_KEY in the script first!');
    process.exit(1);
  }

  runDebugTests().catch(console.error);
}