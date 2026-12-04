let requestedStorage = null;

function getStorage(name) {
  if (typeof window === "undefined") {
    throw new Error("Supabase Auth storage is only available in a browser.");
  }
  return window[name];
}

export const authStorage = {
  getItem(key) {
    return getStorage("sessionStorage").getItem(key) ?? getStorage("localStorage").getItem(key);
  },
  setItem(key, value) {
    const sessionStorage = getStorage("sessionStorage");
    const localStorage = getStorage("localStorage");
    const useSessionStorage = requestedStorage === "session" || (
      requestedStorage === null && sessionStorage.getItem(key) !== null
    );
    const target = useSessionStorage ? sessionStorage : localStorage;
    const other = target === sessionStorage ? localStorage : sessionStorage;
    target.setItem(key, value);
    other.removeItem(key);
  },
  removeItem(key) {
    getStorage("sessionStorage").removeItem(key);
    getStorage("localStorage").removeItem(key);
  },
};

export function setRememberSession(remember) {
  requestedStorage = remember ? "local" : "session";
}

export function clearRememberSession() {
  requestedStorage = null;
}
