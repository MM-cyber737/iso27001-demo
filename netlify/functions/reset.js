const { clearLogs, getClientIp, clearAttempts, jsonResponse } = require("./_utils");

exports.handler = async (event) => {
  const ip = getClientIp(event);
  await clearLogs("weak");
  await clearLogs("strong");
  await clearAttempts(ip);
  return jsonResponse(200, { ok: true, message: "Demo sifirlandi." });
};
