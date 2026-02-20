/**
 * CJ Affiliate Link Search API Test File
 *
 * This file helps test requests to the CJ Affiliate Link Search API.
 * You'll need to replace the placeholder values with your actual API credentials.
 *
 * Documentation: https://developers.cj.com/docs/rest-apis/link-search
 */

// Configuration - Replace these with your actual values
const CONFIG = {
  // Your CJ Developer Key (Personal Access Token)
  developerKey: "YOUR_DEVELOPER_KEY_HERE",

  // Your Website ID (CID)
  websiteId: "YOUR_WEBSITE_ID_HERE",

  // API Base URL
  baseUrl: "https://link-search.api.cj.com/v2/link-search",

  // Request ID for tracking (optional but recommended)
  requestId: `test-${Date.now()}`,
};

/**
 * Make a request to the CJ Link Search API
 * @param {Object} params - Search parameters
 */
async function searchLinks(params = {}) {
  // Default parameters
  const defaultParams = {
    "website-id": CONFIG.websiteId,
    keywords: "furniture",
    "records-per-page": 5,
    "page-number": 1,
    "link-type": "Text Link",
    "promotion-type": "product",
    "advertiser-ids": "joined", // Only advertisers you've joined
    ...params,
  };

  // Build query string
  const queryString = new URLSearchParams(defaultParams).toString();
  const url = `${CONFIG.baseUrl}?${queryString}`;

  // Request headers
  const headers = {
    Authorization: `Bearer ${CONFIG.developerKey}`,
    Accept: "application/json",
    "Content-Type": "application/json",
    "User-Agent": "Test-Script/1.0",
    // Optional: Add request ID for tracking
    "CJ-Request-ID": CONFIG.requestId,
  };

  console.log("🔍 Making request to CJ Link Search API...");
  console.log("📍 URL:", url);
  console.log("📋 Headers:", { ...headers, Authorization: "Bearer [HIDDEN]" });
  console.log("⚙️ Parameters:", defaultParams);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: headers,
    });

    console.log("📊 Response Status:", response.status, response.statusText);
    console.log(
      "📄 Response Headers:",
      Object.fromEntries(response.headers.entries())
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ API Error Response:", errorText);
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log("✅ Success! Response Data:");
    console.log(JSON.stringify(data, null, 2));

    return data;
  } catch (error) {
    console.error("🚨 Request Failed:", error.message);

    if (error.name === "TypeError" && error.message.includes("fetch")) {
      console.error(
        "💡 This might be a CORS issue. Try running this from a server environment."
      );
    }

    throw error;
  }
}

/**
 * Test different search scenarios
 */
async function runTests() {
  console.log("🧪 Starting CJ Link Search API Tests\n");

  // Test 1: Basic furniture search
  console.log("=".repeat(50));
  console.log("Test 1: Basic Furniture Search");
  console.log("=".repeat(50));
  try {
    await searchLinks({
      keywords: "furniture chair sofa",
      "records-per-page": 3,
    });
  } catch (error) {
    console.error("Test 1 failed:", error.message);
  }

  await delay(1000); // Rate limiting

  // Test 2: Electronics search
  console.log("\n" + "=".repeat(50));
  console.log("Test 2: Electronics Search");
  console.log("=".repeat(50));
  try {
    await searchLinks({
      keywords: "laptop computer electronics",
      "records-per-page": 3,
      "link-type": "Banner",
    });
  } catch (error) {
    console.error("Test 2 failed:", error.message);
  }

  await delay(1000); // Rate limiting

  // Test 3: Home decor search
  console.log("\n" + "=".repeat(50));
  console.log("Test 3: Home Decor Search");
  console.log("=".repeat(50));
  try {
    await searchLinks({
      keywords: "home decor lighting",
      "records-per-page": 5,
      "promotion-type": "product",
    });
  } catch (error) {
    console.error("Test 3 failed:", error.message);
  }
}

/**
 * Validate configuration before running tests
 */
function validateConfig() {
  console.log("🔧 Validating Configuration...");

  const missing = [];
  if (CONFIG.developerKey === "YOUR_DEVELOPER_KEY_HERE") {
    missing.push("Developer Key");
  }
  if (CONFIG.websiteId === "YOUR_WEBSITE_ID_HERE") {
    missing.push("Website ID");
  }

  if (missing.length > 0) {
    console.error("❌ Missing required configuration:");
    missing.forEach((item) => console.error(`   - ${item}`));
    console.error(
      "\n📖 Please update the CONFIG object with your actual values:"
    );
    console.error(
      "   1. Get your Developer Key from: https://developers.cj.com/account"
    );
    console.error("   2. Get your Website ID from your CJ account dashboard");
    return false;
  }

  console.log("✅ Configuration looks good!");
  return true;
}

/**
 * Helper function to add delays between requests
 */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Search for links related to a specific product
 * @param {string} productName - Name of the product to search for
 */
async function searchForProduct(productName) {
  console.log(`🔍 Searching for product: "${productName}"`);

  try {
    const results = await searchLinks({
      keywords: productName,
      "records-per-page": 10,
      "link-type": "Text Link",
      "promotion-type": "product",
    });

    if (results && results.links && results.links.length > 0) {
      console.log(
        `✅ Found ${results.links.length} links for "${productName}"`
      );

      // Display first few results
      results.links.slice(0, 3).forEach((link, index) => {
        console.log(`\n📦 Result ${index + 1}:`);
        console.log(`   Advertiser: ${link["advertiser-name"] || "N/A"}`);
        console.log(`   Link Text: ${link["link-name"] || "N/A"}`);
        console.log(`   Category: ${link["category"] || "N/A"}`);
        console.log(
          `   Link: ${link["link-code-html"] || link["click-url"] || "N/A"}`
        );
      });
    } else {
      console.log(`❌ No links found for "${productName}"`);
    }

    return results;
  } catch (error) {
    console.error(`❌ Search failed for "${productName}":`, error.message);
    throw error;
  }
}

// Export functions for use in other files
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    searchLinks,
    searchForProduct,
    runTests,
    CONFIG,
  };
}

// Auto-run tests if this file is executed directly
if (typeof window === "undefined" && require.main === module) {
  console.log("🚀 CJ Affiliate Link Search API Tester");
  console.log("=====================================\n");

  if (validateConfig()) {
    runTests()
      .then(() => {
        console.log("\n🎉 All tests completed!");
      })
      .catch((error) => {
        console.error("\n💥 Test suite failed:", error.message);
        process.exit(1);
      });
  } else {
    console.log(
      "\n⚠️  Please configure your API credentials before running tests."
    );
    process.exit(1);
  }
}

// Browser-specific setup
if (typeof window !== "undefined") {
  console.log("🌐 Browser environment detected");
  console.log(
    "💡 You can call searchLinks() or searchForProduct() from the browser console"
  );
  console.log(
    "⚠️  Note: You may encounter CORS issues in the browser. Consider using a proxy or server."
  );

  // Make functions available globally
  window.CJTest = {
    searchLinks,
    searchForProduct,
    runTests,
    CONFIG,
  };
}
