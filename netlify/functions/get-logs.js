const { getLogs, jsonResponse } = require("./_utils");

exports.handler = async (event) => {
  const version = (event.queryStringParameters && event.queryStringParameters.version) || "weak";
  if (version !== "weak" && version !== "strong") {
    return jsonResponse(400, { error: "version weak ve ya strong olmalidir" });
  }
  const logs = await getLogs(version);
  return jsonResponse(200, { logs });
};
