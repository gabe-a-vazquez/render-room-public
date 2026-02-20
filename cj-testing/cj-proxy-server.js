/**
 * Simple CORS Proxy Server for CJ Affiliate API
 *
 * This creates a local server that proxies requests to the CJ API,
 * bypassing CORS restrictions for browser testing.
 *
 * Usage:
 * 1. Run: node cj-proxy-server.js
 * 2. Update your HTML file to use: http://localhost:3001/api/cj-search
 */

import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import xml2js from 'xml2js';

const app = express();
const PORT = 3001;

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Serve static files (including your HTML test file)
app.use(express.static('.'));

/**
 * Proxy endpoint for CJ Link Search API
 */
app.get('/api/cj-search', async (req, res) => {
  try {
    console.log('🔍 Proxying CJ API request...');
    console.log('📋 Query params:', req.query);

    // Extract auth header
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        error: 'Missing Authorization header'
      });
    }

    // Build CJ API URL
    const queryString = new URLSearchParams(req.query).toString();
    const cjApiUrl = `https://link-search.api.cj.com/v2/link-search?${queryString}`;

    console.log('📍 CJ API URL:', cjApiUrl);

    // Make request to CJ API with proper headers
    const response = await fetch(cjApiUrl, {
      method: 'GET',
      headers: {
        'Authorization': authHeader,
        'Accept': 'application/xml', // CJ API typically returns XML, not JSON
        'User-Agent': 'Mozilla/5.0 (compatible; CJ-Proxy-Server/1.0)',
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    console.log('📊 CJ API Response:', response.status, response.statusText);

    // Handle response
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ CJ API Error:', errorText);

      // Log response headers for debugging
      console.error('🔍 Response Headers:', Object.fromEntries(response.headers.entries()));

      return res.status(response.status).json({
        error: `CJ API Error: ${response.status} ${response.statusText}`,
        details: errorText,
        headers: Object.fromEntries(response.headers.entries())
      });
    }

    // CJ API returns XML, so we need to parse it
    const xmlText = await response.text();
    console.log('📄 Raw XML Response:', xmlText.substring(0, 500) + '...');

    try {
      // Parse XML to JSON
      const parser = new xml2js.Parser({ explicitArray: false, mergeAttrs: true });
      const jsonData = await parser.parseStringPromise(xmlText);

      console.log('✅ Success! Converted XML to JSON');
      console.log('📊 JSON Data Keys:', Object.keys(jsonData));

      res.json(jsonData);
    } catch (parseError) {
      console.error('❌ XML Parse Error:', parseError.message);

      // Return raw XML if parsing fails
      res.json({
        raw_xml: xmlText,
        parse_error: parseError.message
      });
    }

  } catch (error) {
    console.error('🚨 Proxy error:', error.message);
    res.status(500).json({
      error: 'Proxy server error',
      details: error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log('🚀 CJ Proxy Server Started!');
  console.log('=====================================');
  console.log(`📍 Server running at: http://localhost:${PORT}`);
  console.log(`🔗 Test your HTML file at: http://localhost:${PORT}/test-cj-browser.html`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log(`🔧 API endpoint: http://localhost:${PORT}/api/cj-search`);
  console.log('');
  console.log('💡 To use this proxy, update your HTML file to use:');
  console.log('   http://localhost:3001/api/cj-search instead of the CJ API URL');
  console.log('');
  console.log('⚠️  Make sure to install dependencies first:');
  console.log('   npm install express cors node-fetch');
});