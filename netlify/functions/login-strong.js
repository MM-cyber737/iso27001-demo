const bcrypt = require("bcryptjs");
const {
  USERNAME,
  PASSWORD_HASH,
  RATE_LIMIT_MAX_ATTEMPTS,
  RATE_LIMIT_WINDOW_MS,
  getClientIp,
  appendLog,
  getAttempts,
  setAttempts,
  clearAttempts,
  jsonResponse,
} = require("./_utils");

// GUCLU VERSIYA - A.5.17 / A.8.5 / A.8.24 / A.8.15 nezaretleri:
// 1) IP-ye gore cehd limiti (brute-force qarsisi alinir)
// 2) Parol bcrypt hash ile yoxlanilir
// 3) Cookie Secure + HttpOnly + SameSite ile qoyulur
// 4) Her ceh qeyd olunur (loglama)

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Yalniz POST qebul olunur" });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch (e) {
    return jsonResponse(400, { error: "Yanlis sorgu govdesi" });
  }

  const { username, password } = body;
  const ip = getClientIp(event);

  const now = Date.now();
  const attempts = await getAttempts(ip);

  // Pencere bitibse sayğaci sifirla
  if (now - attempts.firstAttempt > RATE_LIMIT_WINDOW_MS) {
    attempts.count = 0;
    attempts.firstAttempt = now;
  }

  if (attempts.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    await appendLog("strong", {
      ip,
      event: `IP bloklandi (${RATE_LIMIT_MAX_ATTEMPTS}+ cehd) - ${username || "bos"}`,
      level: "critical",
    });
    return jsonResponse(429, {
      ok: false,
      message: `Cox sayda ugursuz cehd. Bu IP movcud pencere ucun muveqqeti bloklanib.`,
    });
  }

  const passwordMatches =
    typeof password === "string" ? await bcrypt.compare(password, PASSWORD_HASH) : false;
  const success = username === USERNAME && passwordMatches;

  if (!success) {
    attempts.count += 1;
    await setAttempts(ip, attempts);
    await appendLog("strong", {
      ip,
      event: `Ugursuz giris cehdi (${username || "bos"}) - cehd ${attempts.count}/${RATE_LIMIT_MAX_ATTEMPTS}`,
      level: "warning",
    });
    return jsonResponse(401, { ok: false, message: "Istifadeci adi ve ya parol sehvdir." });
  }

  await clearAttempts(ip);
  await appendLog("strong", {
    ip,
    event: `Ugurlu giris (${username})`,
    level: "info",
  });

  return {
    statusCode: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": "session=strong-demo-token; Path=/; Secure; HttpOnly; SameSite=Strict",
    },
    body: JSON.stringify({ ok: true, message: "Giris ugurlu oldu (GUCLU versiya)." }),
  };
};
