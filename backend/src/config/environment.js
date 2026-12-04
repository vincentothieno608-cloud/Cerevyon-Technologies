// config/environment.js — Single source of truth for env vars
// Paste this file as-is. Never hardcode secrets in code.
import dotenv from "dotenv";
dotenv.config();

function required(name, fallback) {
  const v = process.env[name] || fallback;
  if (!v) throw new Error(`Missing env var: ${name} — add it to backend/.env`);
  return v;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT || 3001),
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",
  SUPABASE_URL: required("SUPABASE_URL"),
  SUPABASE_ANON_KEY: required("SUPABASE_ANON_KEY"),
  SUPABASE_SERVICE_ROLE_KEY: required("SUPABASE_SERVICE_ROLE_KEY"),
};
