import { getShortLinksStore } from "./_shared/store.js";

const CODE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(body)
  };
}

function requireAdmin(event) {
  const expected = process.env.ADMIN_TOKEN;
  const headerToken = event.headers["x-admin-token"] || event.headers["X-Admin-Token"];
  const authHeader = event.headers.authorization || event.headers.Authorization || "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  return Boolean(expected && (headerToken === expected || bearerToken === expected));
}

function parseBody(event) {
  try {
    return JSON.parse(event.body || "{}");
  } catch {
    return null;
  }
}

export async function handler(event) {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });
  if (!requireAdmin(event)) return json(401, { error: "管理 Token 驗證失敗" });

  const body = parseBody(event);
  if (!body) return json(400, { error: "JSON 格式錯誤" });

  const code = String(body.code || "").trim();
  if (!CODE_PATTERN.test(code)) {
    return json(400, { error: "短碼只能包含英文字母、數字、短橫線與底線" });
  }

  await getShortLinksStore(event).delete(code);
  return json(200, { ok: true });
}
