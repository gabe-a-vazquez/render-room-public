/**
 * Utility to check which environment file is being used
 */

export const checkEnvironment = () => {
  const apiUrl = import.meta.env.API_URL;
  const supabaseUrl = import.meta.env.SUPABASE_URL;

  console.log("🔧 Environment Check:");
  console.log("  API_URL:", apiUrl);
  console.log("  SUPABASE_URL:", supabaseUrl);

  if (apiUrl === "http://localhost:8000") {
    console.log("  ✅ Using .env.local (local backend)");
  } else if (apiUrl === "https://your-backend-url.com") {
    console.log("  ⚠️  Using .env (production backend)");
  } else {
    console.log("  ❓ Unknown API URL configuration");
  }

  if (supabaseUrl === "http://127.0.0.1:54321") {
    console.log("  ✅ Using local Supabase");
  } else {
    console.log("  🌐 Using production Supabase");
  }
};