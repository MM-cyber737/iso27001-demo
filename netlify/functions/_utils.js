const { getStore } = require("@netlify/blobs");

// Demo ucun sadelesdirilmis kimlik melumati
// Zeif versiyada: aciq metn muqayise
// Guclu versiyada: bcrypt hash istifade olunur
const USERNAME = "admin";
const PASSWORD_PLAIN = "admin123"; // zeif versiya ucun
const PASSWORD_HASH = "$2a$10$CK5DmXKy19YFNiyam5tfS.6xfqkuRKQ8Owq.hkLPhS0PNsFzBpVEm"; // "admin123" bcrypt hash (guclu versiya ucun)

const RATE_LIMIT_MAX_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 2 * 60 * 1000; // 2 deqiqe

function getClientIp(event) {
  const h = event.headers || {};
  return (
    h["x-nf-client-connection-ip"] ||
    h["x-forwarded-for"]?.split(",")[0]?.trim() ||
    "bilinmir"
  );
}

function logsStore() {
  return getStore("logs");
}

function attemptsStore() {
  return getStore("attempts");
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
    return data && typeof data === "object" ? data : { count: 0, firstAttempt: Date.now() };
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
