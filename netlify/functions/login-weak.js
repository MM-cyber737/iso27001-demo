const { USERNAME, PASSWORD_PLAIN, getClientIp, appendLog, jsonResponse } = require("./_utils");

// ZEIF VERSIYA - qesden boraxilmis problemler:
// 1) Cehd limiti yoxdur -> brute-force mumkundur
// 2) Parol aciq metnle muqayise olunur (hash yoxdur)
// 3) Cookie-de Secure/HttpOnly bayraqlari yoxdur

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

  const success = username === USERNAME && password === PASSWORD_PLAIN;

  await appendLog("weak", {
    ip,
    event: success
      ? `Ugurlu giris (${username})`
      : `Ugursuz giris cehdi (${username || "bos"})`,
    level: success ? "info" : "warning",
  });

  if (success) {
    // Qesden zeif cookie: Secure yoxdur, HttpOnly yoxdur
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": "session=weak-demo-token; Path=/", // Secure/HttpOnly QESDEN yoxdur
      },
      body: JSON.stringify({ ok: true, message: "Giris ugurlu oldu (ZEIF versiya)." }),
    };
  }

  return jsonResponse(401, { ok: false, message: "Istifadeci adi ve ya parol sehvdir." });
};
