const { getStore } = require("@netlify/blobs");

// Demo ucun sadelesdirilmis kimlik melumati
// Zeif versiyada: aciq metn muqayise
// Guclu versiyada: bcrypt hash istifade olunur
const USERNAME = "admin";
const PASSWORD_PLAIN = "admin123"; // zeif versiya ucun
const PASSWORD_HASH = "$2a$10$CK5DmXKy19YFNiyam5tfS.6xfqkuRKQ8Owq.hkLPhS0PNsFzBpVEm"; // "admin123" bcrypt hash (guclu versiya ucun)

const RATE_LIMIT_MAX_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 2 * 60 * 1000; // 2 deqiqe

// Netlify Blobs olmadigi muhitlerde fallback kimi istifade olunan yaddas
const memoryStore =
  globalThis.__aztechMemoryStore ||
  (globalThis.__aztechMemoryStore = new Map());

function createSafeStore(name) {
  let blobStore = null;
  try {
    blobStore = getStore(name);
  } catch (e) {
    blobStore = null;
  }

  return {
    async get(key, options = {}) {
      if (blobStore) {
        try {
          return await blobStore.get(key, options);
        } catch (e) {
          // Blobs muhit xetasinde yaddasa kec
        }
      }
      const fullKey = `${name}:${key}`;
      if (!memoryStore.has(fullKey)) return null;
      const val = memoryStore.get(fullKey);
      if (options.type === "json") {
        return typeof val === "string" ? JSON.parse(val) : val;
      }
      return val;
    },

    async setJSON(key, value) {
      const fullKey = `${name}:${key}`;
      memoryStore.set(fullKey, JSON.stringify(value));
      if (blobStore) {
        try {
          await blobStore.setJSON(key, value);
        } catch (e) {
          // Blobs yazila bilmese belə yaddasda saxlanilir
        }
      }
    },
  };
}

function getClientIp(event) {
  const h = event.headers || {};
  return (
    h["x-nf-client-connection-ip"] ||
    h["x-forwarded-for"]?.split(",")[0]?.trim() ||
    "bilinmir"
  );
}

function logsStore() {
  return createSafeStore("logs");
}

function attemptsStore() {
  return createSafeStore("attempts");
}

async function appendLog(version, entry) {
  const store = logsStore();
  const key = `log-${version}`;
  let list = [];
  try {
    const existing = await store.get(key, { type: "json" });
    if (Array.isArray(existing)) list = existing;
  } catch (e) {
    list = [];
  }
  list.unshift({ ...entry, time: new Date().toISOString() });
  // son 50 qeydi saxla
  list = list.slice(0, 50);
  await store.setJSON(key, list);
  return list;
}

async function getLogs(version) {
  const store = logsStore();
  const key = `log-${version}`;
  try {
    const existing = await store.get(key, { type: "json" });
    return Array.isArray(existing) ? existing : [];
  } catch (e) {
    return [];
  }
}

async function clearLogs(version) {
  const store = logsStore();
  await store.setJSON(`log-${version}`, []);
}

async function getAttempts(ip) {
  const store = attemptsStore();
  try {
    const data = await store.get(`attempts-${ip}`, { type: "json" });
    return data && typeof data === "object"
      ? data
      : { count: 0, firstAttempt: Date.now() };
  } catch (e) {
    return { count: 0, firstAttempt: Date.now() };
  }
}

async function setAttempts(ip, data) {
  const store = attemptsStore();
  await store.setJSON(`attempts-${ip}`, data);
}

async function clearAttempts(ip) {
  const store = attemptsStore();
  await store.setJSON(`attempts-${ip}`, { count: 0, firstAttempt: Date.now() });
}

function jsonResponse(statusCode, bodyObj, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      ...extraHeaders,
    },
    body: JSON.stringify(bodyObj),
  };
}

module.exports = {
  USERNAME,
  PASSWORD_PLAIN,
  PASSWORD_HASH,
  RATE_LIMIT_MAX_ATTEMPTS,
  RATE_LIMIT_WINDOW_MS,
  getClientIp,
  appendLog,
  getLogs,
  clearLogs,
  getAttempts,
  setAttempts,
  clearAttempts,
  jsonResponse,
};
