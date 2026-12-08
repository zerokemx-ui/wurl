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

function isSafeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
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

  const blobStore = getShortLinksStore(event);
  const existing = await blobStore.get(code, { type: "json" });
  if (!existing) return json(404, { error: "找不到此短碼" });

  const next = { ...existing };
  if (body.targetUrl !== undefined) {
    const targetUrl = String(body.targetUrl || "").trim();
    if (!isSafeHttpUrl(targetUrl)) {
      return json(400, { error: "長網址只允許 http:// 或 https://" });
    }
    next.targetUrl = targetUrl;
  }
  if (body.title !== undefined) next.title = String(body.title || "").trim();
  if (body.note !== undefined) next.note = String(body.note || "").trim();
  if (body.enabled !== undefined) next.enabled = Boolean(body.enabled);
  next.updatedAt = new Date().toISOString();

  await blobStore.setJSON(code, next);
  return json(200, { link: next });
}
