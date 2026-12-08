import { getShortLinksStore } from "./_shared/store.js";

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

export async function handler(event) {
  if (event.httpMethod !== "GET") return json(405, { error: "Method not allowed" });
  if (!requireAdmin(event)) return json(401, { error: "管理 Token 驗證失敗" });

  const blobStore = getShortLinksStore(event);
  const { blobs } = await blobStore.list();
  const links = await Promise.all(
    blobs.map(async ({ key }) => blobStore.get(key, { type: "json" }))
  );

  const sortedLinks = links
    .filter(Boolean)
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  return json(200, { links: sortedLinks });
}
