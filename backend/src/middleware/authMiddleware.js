import { supabase } from "../database/supabase.js";
import { requireUser } from "./require-user.js";

export const protect = requireUser;

export function requireRole(...roles) {
  return async (request, response, next) => {
    if (!request.user) {
      return response.status(401).json({ error: "Sign in is required." });
    }
    if (roles.length === 0) return next();

    const { data: profile, error } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("id", request.user.id)
      .maybeSingle();

    if (error) return next(error);
    if (!profile || !roles.includes(profile.role)) {
      return response.status(403).json({ error: "You don't have permission for this." });
    }

    return next();
  };
}
