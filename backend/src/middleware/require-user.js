const { createUserClient, supabase } = require("../database/supabase");

function createRequireUser({ authClient, createUserClient: createAuthenticatedClient }) {
  return async function requireUser(request, response, next) {
    const accessToken = request.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];

    if (!accessToken) {
      return response.status(401).json({ error: "Sign in is required." });
    }

    const { data, error } = await authClient.auth.getUser(accessToken);

    if (error || !data.user) {
      return response.status(401).json({ error: "A valid Supabase sign-in session is required." });
    }

    request.user = data.user;
    request.supabase = createAuthenticatedClient(accessToken);
    return next();
  };
}

const requireUser = createRequireUser({
  authClient: supabase,
  createUserClient,
});

module.exports = requireUser;
module.exports.createRequireUser = createRequireUser;
module.exports.requireUser = requireUser;
