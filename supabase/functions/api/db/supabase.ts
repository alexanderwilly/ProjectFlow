import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

// Local dev reads backend/.env; on the Edge Runtime there is no .env to read.
try {
  dotenv.config();
} catch {
  // No filesystem access (Edge Runtime) — env vars are injected by the platform.
}

// On Supabase Edge Functions, SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are injected
// by the platform and cannot be overridden as secrets. Locally they come from .env.
const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseKey =
  process.env.SUPABASE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!supabaseUrl || !supabaseKey) {
  console.warn("Warning: SUPABASE_URL or SUPABASE_KEY is not defined in environment variables.");
}

const supabaseClient = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

export { supabaseClient };
