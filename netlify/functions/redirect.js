import { getShortLinksStore } from "./_shared/store.js";

const CODE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

function html(statusCode, content) {
  return {
    statusCode,
    headers: { "Content-Type": "text/html; charset=utf-8" },
    body: `<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${statusCode}</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f7fa;color:#18202f;font-family:system-ui,-apple-system,"Segoe UI","Noto Sans TC",sans-serif}
    main{width:min(520px,calc(100% - 32px));padding:36px;background:white;border:1px solid #e7ebf0;border-radius:24px;box-shadow:0 20px 50px rgba(27,39,65,.08);text-align:center}
    h1{margin:0 0 12px;font-size:32px}p{margin:0;color:#697386;line-height:1.7}
  </style>
</head>
<body><main>${content}</main></body>
</html>`
  };
}

function getCode(event) {
  const queryCode = event.queryStringParameters?.code || event.queryStringParameters?.splat;
  if (queryCode) return queryCode;

  const path = event.path || "";
  const functionPrefix = "/.netlify/functions/redirect/";
  if (path.includes(functionPrefix)) {
    return path.split(functionPrefix)[1];
  }

  return path.replace(/^\/+/, "").split("/")[0];
}

export async function handler(event) {
  const code = decodeURIComponent(String(getCode(event) || "").trim());
  if (!CODE_PATTERN.test(code)) {
    return html(404, "<h1>找不到短網址</h1><p>請確認短碼是否正確。</p>");
  }

  const blobStore = getShortLinksStore(event);
  const link = await blobStore.get(code, { type: "json" });
  if (!link) {
    return html(404, "<h1>找不到短網址</h1><p>請確認短碼是否正確。</p>");
  }
  if (!link.enabled) {
    return html(410, "<h1>此短網址已停用</h1><p>如需重新啟用，請聯絡管理者。</p>");
  }

  const now = new Date().toISOString();
  await blobStore.setJSON(code, {
    ...link,
    clicks: Number(link.clicks || 0) + 1,
    lastClickedAt: now,
    updatedAt: now
  });

  return {
    statusCode: 302,
    headers: {
      Location: link.targetUrl,
      "Cache-Control": "no-store"
    },
    body: ""
  };
}
