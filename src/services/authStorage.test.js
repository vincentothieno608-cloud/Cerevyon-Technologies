import assert from "node:assert/strict";
import test from "node:test";
import { authStorage, clearRememberSession, setRememberSession } from "./authStorage.js";

function createStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

test("remembered sessions persist in local storage and can be restored", () => {
  const previousWindow = globalThis.window;
  globalThis.window = { localStorage: createStorage(), sessionStorage: createStorage() };
  try {
    setRememberSession(true);
    authStorage.setItem("auth-token", "remembered-session");
    clearRememberSession();

    assert.equal(window.localStorage.getItem("auth-token"), "remembered-session");
    assert.equal(window.sessionStorage.getItem("auth-token"), null);
    assert.equal(authStorage.getItem("auth-token"), "remembered-session");
  } finally {
    clearRememberSession();
    globalThis.window = previousWindow;
  }
});

test("sessions without remember-me stay in session storage", () => {
  const previousWindow = globalThis.window;
  globalThis.window = { localStorage: createStorage(), sessionStorage: createStorage() };
  try {
    setRememberSession(false);
    authStorage.setItem("auth-token", "tab-session");
    clearRememberSession();

    assert.equal(window.sessionStorage.getItem("auth-token"), "tab-session");
    assert.equal(window.localStorage.getItem("auth-token"), null);
    assert.equal(authStorage.getItem("auth-token"), "tab-session");
  } finally {
    clearRememberSession();
    globalThis.window = previousWindow;
  }
});

test("changing remember-me moves the session and removes the old copy", () => {
  const previousWindow = globalThis.window;
  globalThis.window = { localStorage: createStorage(), sessionStorage: createStorage() };
  try {
    setRememberSession(true);
    authStorage.setItem("auth-token", "initial-session");
    setRememberSession(false);
    authStorage.setItem("auth-token", "tab-session");
    clearRememberSession();

    assert.equal(window.sessionStorage.getItem("auth-token"), "tab-session");
    assert.equal(window.localStorage.getItem("auth-token"), null);
  } finally {
    clearRememberSession();
    globalThis.window = previousWindow;
  }
});
