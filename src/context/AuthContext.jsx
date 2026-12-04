import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as authService from "../services/authService";
import { supabase } from "../services/supabaseClient";

const AuthContext = createContext(null);

function toAppUser(authUser, profile) {
  const email = authUser.email || "";
  const name = profile?.full_name || authUser.user_metadata?.full_name || email.split("@")[0] || "User";
  return {
    id: authUser.id,
    email,
    name,
    fullName: name,
    role: profile?.role || "student",
    createdAt: profile?.created_at || authUser.created_at,
  };
}

export function AuthProvider({ children }) {
  const [authUser, setAuthUser] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    authService.clearLegacyBackendSession();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setAuthUser(session?.user || null);
        setSessionReady(true);
        if (!session?.user) setError("");
      }
    });

    authService.getCurrentSession()
      .then((session) => {
        if (active) {
          setAuthUser(session?.user || null);
          setSessionReady(true);
          if (!session?.user) setError("");
        }
      })
      .catch((sessionError) => {
        if (!active) return;
        console.error("Unable to restore the Supabase Auth session.", sessionError);
        setError("Unable to restore your sign-in session. Please try signing in again.");
        setAuthUser(null);
        setSessionReady(true);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!sessionReady) return () => { active = false; };
    if (!authUser) {
      setUser(null);
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    setError("");
    authService.getProfile(authUser.id)
      .then((profile) => {
        if (active) setUser(toAppUser(authUser, profile));
      })
      .catch((profileError) => {
        if (!active) return;
        console.error("Unable to load the Supabase user profile.", profileError);
        setError("Your account is signed in, but its profile could not be loaded.");
        setUser(toAppUser(authUser, null));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [authUser, sessionReady]);

  const signup = useCallback(async (details) => {
    const result = await authService.signup(details);
    if (result.session) setAuthUser(result.user);
    return {
      user: result.user,
      needsEmailConfirmation: result.needsEmailConfirmation,
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const signedInUser = await authService.login(credentials);
    setAuthUser(signedInUser);
    return signedInUser;
  }, []);

  const loginWithPasskey = useCallback(async (remember) => {
    const signedInUser = await authService.loginWithPasskey(remember);
    setAuthUser(signedInUser);
    return signedInUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setAuthUser(null);
      setUser(null);
    }
  }, []);

  const value = {
    user,
    isAuthenticated: !!authUser,
    loading,
    error,
    signup,
    login,
    loginWithPasskey,
    logout,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
