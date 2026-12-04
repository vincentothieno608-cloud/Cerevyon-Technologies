// config/cors.js — CORS for CEREVYON frontend only
import cors from "cors";
import { env } from "./environment.js";

// Allow: your Vite dev server + your deployed frontend
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  env.FRONTEND_URL,
].filter(Boolean);

export const corsMiddleware = cors({
  origin: (origin, cb) => {
    // Allow no-origin requests (Postman, curl, mobile)
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error(`CORS blocked: ${origin} not allowed`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
});

export default corsMiddleware;
