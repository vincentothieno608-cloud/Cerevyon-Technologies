import assert from "node:assert/strict";
import test from "node:test";

process.env.SUPABASE_URL = process.env.SUPABASE_URL || "https://example.supabase.co";
process.env.SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "test-anon-key";
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "test-service-role-key";

const { createRequireUser } = await import("../src/middleware/require-user.js");

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("Supabase authentication rejects requests without a bearer token", async () => {
  let authCalled = false;
  const requireUser = createRequireUser({
    authClient: { auth: { getUser: async () => { authCalled = true; } } },
    createUserClient: () => ({}),
  });
  const response = createResponse();
  await requireUser({ get: () => undefined }, response, () => {});

  assert.equal(response.statusCode, 401);
  assert.equal(authCalled, false);
});

test("Supabase authentication rejects invalid access tokens", async () => {
  const requireUser = createRequireUser({
    authClient: { auth: { getUser: async () => ({ data: { user: null }, error: new Error("invalid") }) } },
    createUserClient: () => ({}),
  });
  const response = createResponse();
  await requireUser({ get: () => "Bearer invalid-token" }, response, () => {});

  assert.equal(response.statusCode, 401);
  assert.match(response.body.error, /Supabase sign-in session/);
});

test("valid Supabase sessions attach the user and user-scoped client", async () => {
  const user = { id: "supabase-user-id", email: "user@example.com" };
  const userClient = { from: () => ({}) };
  let nextCalled = false;
  const requireUser = createRequireUser({
    authClient: { auth: { getUser: async (token) => {
      assert.equal(token, "access-token");
      return { data: { user }, error: null };
    } } },
    createUserClient: (token) => {
      assert.equal(token, "access-token");
      return userClient;
    },
  });
  const request = { get: () => "Bearer access-token" };
  const response = createResponse();

  await requireUser(request, response, () => { nextCalled = true; });

  assert.equal(nextCalled, true);
  assert.equal(request.user, user);
  assert.equal(request.supabase, userClient);
});
