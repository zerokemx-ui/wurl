import { getShortLinksStore } from "./_shared/store.js";

const CODE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const AUTO_CODE_CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(body)
  };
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

function randomCode(length = 6) {
  return Array.from({ length }, () => AUTO_CODE_CHARS[Math.floor(Math.random() * AUTO_CODE_CHARS.length)]).join("");
}

async function generateUniqueCode(blobStore) {
  for (let i = 0; i < 30; i += 1) {
    const code = randomCode();
    const exists = await blobStore.get(code, { type: "json" });
    if (!exists) return code;
  }
  throw new Error("短碼產生失敗，請稍後再試");
}

export async function handler(event) {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

  const body = parseBody(event);
  if (!body) return json(400, { error: "JSON 格式錯誤" });

  const targetUrl = String(body.targetUrl || "").trim();
  if (!isSafeHttpUrl(targetUrl)) {
    return json(400, { error: "長網址只允許 http:// 或 https://" });
  }

  const blobStore = getShortLinksStore(event);
  const code = String(body.code || "").trim() || await generateUniqueCode(blobStore);
  if (!CODE_PATTERN.test(code)) {
    return json(400, { error: "短碼只能包含英文字母、數字、短橫線與底線" });
  }

  const existing = await blobStore.get(code, { type: "json" });
  if (existing) return json(409, { error: "此短碼已存在，請換一個短碼" });

  const now = new Date().toISOString();
  const link = {
    code,
    targetUrl,
    title: String(body.title || "").trim(),
    note: String(body.note || "").trim(),
    createdAt: now,
    updatedAt: now,
    lastClickedAt: null,
    clicks: 0,
    enabled: true
  };

  await blobStore.setJSON(code, link);
  return json(201, { link });
}
