const TOKEN_KEY = "short_url_admin_token";
const CODE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const state = {
  links: [],
  filter: "all",
  search: "",
  currentQrUrl: ""
};

const $ = (selector) => document.querySelector(selector);
const els = {
  authStatus: $("#authStatus"),
  adminStatusCard: $("#adminStatusCard"),
  logoutButton: $("#logoutButton"),
  publicHome: $("#publicHome"),
  publicCreateForm: $("#publicCreateForm"),
  publicTargetUrl: $("#publicTargetUrl"),
  publicCode: $("#publicCode"),
  publicTitle: $("#publicTitle"),
  publicNote: $("#publicNote"),
  publicCreateButton: $("#publicCreateButton"),
  publicResult: $("#publicResult"),
  publicResultUrl: $("#publicResultUrl"),
  publicResultTarget: $("#publicResultTarget"),
  publicResultQr: $("#publicResultQr"),
  publicCopyButton: $("#publicCopyButton"),
  publicDownloadQrButton: $("#publicDownloadQrButton"),
  tokenPanel: $("#tokenPanel"),
  tokenForm: $("#tokenForm"),
  tokenInput: $("#tokenInput"),
  mainContent: $("#mainContent"),
  totalLinks: $("#totalLinks"),
  enabledLinks: $("#enabledLinks"),
  totalClicks: $("#totalClicks"),
  createForm: $("#createForm"),
  createButton: $("#createButton"),
  targetUrl: $("#targetUrl"),
  code: $("#code"),
  title: $("#title"),
  note: $("#note"),
  enabled: $("#enabled"),
  previewShortUrl: $("#previewShortUrl"),
  previewTarget: $("#previewTarget"),
  previewQr: $("#previewQr"),
  downloadPreviewQr: $("#downloadPreviewQr"),
  searchInput: $("#searchInput"),
  linksTable: $("#linksTable"),
  tableWrap: $("#tableWrap"),
  emptyState: $("#emptyState"),
  loadingState: $("#loadingState"),
  exportCsvButton: $("#exportCsvButton"),
  qrModal: $("#qrModal"),
  qrModalUrl: $("#qrModalUrl"),
  modalQr: $("#modalQr"),
  downloadModalQr: $("#downloadModalQr"),
  editModal: $("#editModal"),
  editForm: $("#editForm"),
  editCode: $("#editCode"),
  editTargetUrl: $("#editTargetUrl"),
  editTitle: $("#editTitle"),
  editNote: $("#editNote"),
  editEnabled: $("#editEnabled"),
  editSaveButton: $("#editSaveButton"),
  toastArea: $("#toastArea")
};

function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function shortUrl(code) {
  return `${window.location.origin}/${code}`;
}

function apiHeaders(includeToken = true) {
  const headers = { "Content-Type": "application/json" };
  if (includeToken) headers["x-admin-token"] = getToken();
  return headers;
}

async function api(path, options = {}, includeToken = true) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...apiHeaders(includeToken),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "API 請求失敗");
  }
  return data;
}

function readOptionalCode(input) {
  const code = input.value.trim();
  input.setCustomValidity("");

  if (!code) return "";

  let message = "";
  if (/^https?:\/\//i.test(code)) {
    message = "完整網址請貼在「長網址」欄位；這裡只填 bg363 這類短碼。";
  } else if (!CODE_PATTERN.test(code)) {
    message = "自訂短碼只能包含英文字母、數字、短橫線與底線，例如 bg363。";
  }

  if (message) {
    input.setCustomValidity(message);
    input.reportValidity();
    throw new Error(message);
  }

  return code;
}

function addOptionalCode(payload, code) {
  if (code) payload.code = code;
  return payload;
}

function toast(message, type = "success") {
  const item = document.createElement("div");
  item.className = `toast ${type === "error" ? "error" : ""}`;
  item.textContent = message;
  els.toastArea.appendChild(item);
  setTimeout(() => item.remove(), 3200);
}

function setLoading(button, isLoading, label) {
  if (!button) return;
  if (isLoading) {
    button.dataset.originalText = button.textContent;
    button.textContent = label;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
  }
}

function updateAuthUi() {
  const isAdminPage = window.location.pathname.replace(/\/+$/, "") === "/admin";
  const hasToken = Boolean(getToken());
  els.authStatus.textContent = hasToken ? "已輸入 Token" : "尚未驗證";
  els.publicHome.classList.toggle("is-hidden", isAdminPage);
  els.tokenPanel.classList.toggle("is-hidden", !isAdminPage || hasToken);
  els.mainContent.classList.toggle("is-hidden", !isAdminPage || !hasToken);
  els.adminStatusCard.classList.toggle("is-hidden", !isAdminPage);
  els.logoutButton.classList.toggle("is-hidden", !isAdminPage);
}

function formatDate(value) {
  if (!value) return "尚未點擊";
  const date = new Date(value);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return `今天 ${date.toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" })}`;
  }
  return date.toLocaleDateString("zh-TW", { month: "2-digit", day: "2-digit" }) + " " + date.toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" });
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function filteredLinks() {
  const keyword = state.search.trim().toLowerCase();
  return state.links.filter((link) => {
    const statusMatch = state.filter === "all" || (state.filter === "enabled" ? link.enabled : !link.enabled);
    const text = [link.code, link.title, link.targetUrl, link.note].join(" ").toLowerCase();
    return statusMatch && (!keyword || text.includes(keyword));
  });
}

function renderStats() {
  els.totalLinks.textContent = state.links.length.toLocaleString("zh-TW");
  els.enabledLinks.textContent = state.links.filter((link) => link.enabled).length.toLocaleString("zh-TW");
  els.totalClicks.textContent = state.links.reduce((sum, link) => sum + Number(link.clicks || 0), 0).toLocaleString("zh-TW");
}

function renderTable() {
  const rows = filteredLinks();
  els.emptyState.classList.toggle("is-hidden", rows.length > 0 || state.links.length === 0);
  els.tableWrap.classList.toggle("is-hidden", rows.length === 0);

  if (state.links.length === 0) {
    els.emptyState.classList.remove("is-hidden");
    els.tableWrap.classList.add("is-hidden");
  }

  els.linksTable.innerHTML = rows.map((link) => `
    <tr>
      <td>
        <div class="code-cell">
          <span>${escapeHtml(link.code)}</span>
          <button class="icon-button" type="button" title="複製短網址" data-action="copy" data-code="${escapeHtml(link.code)}">⧉</button>
        </div>
      </td>
      <td>${escapeHtml(link.title || "未命名")}</td>
      <td class="url-cell" title="${escapeHtml(link.targetUrl)}">${escapeHtml(link.targetUrl)}</td>
      <td>${Number(link.clicks || 0).toLocaleString("zh-TW")}</td>
      <td><span class="badge ${link.enabled ? "enabled" : "disabled"}">${link.enabled ? "啟用" : "停用"}</span></td>
      <td>${formatDate(link.createdAt)}</td>
      <td>${formatDate(link.lastClickedAt)}</td>
      <td>
        <div class="actions">
          <button class="ghost-button" type="button" data-action="qr" data-code="${escapeHtml(link.code)}">QR</button>
          <button class="ghost-button" type="button" data-action="edit" data-code="${escapeHtml(link.code)}">編輯</button>
          <button class="ghost-button" type="button" data-action="toggle" data-code="${escapeHtml(link.code)}">${link.enabled ? "停用" : "啟用"}</button>
          <button class="ghost-button danger-button" type="button" data-action="delete" data-code="${escapeHtml(link.code)}">刪除</button>
        </div>
      </td>
    </tr>
  `).join("");
}

function render() {
  renderStats();
  renderTable();
}

function drawQr(target, url, size = 180) {
  if (!window.QRCode || !url) {
    target.innerHTML = "";
    return;
  }
  target.innerHTML = "";
  new window.QRCode(target, {
    text: url,
    width: size,
    height: size,
    colorDark: "#18202f",
    colorLight: "#ffffff",
    correctLevel: window.QRCode.CorrectLevel.M
  });
}

function updatePreview() {
  const code = els.code.value.trim() || "auto123";
  const url = shortUrl(code);
  els.previewShortUrl.textContent = url;
  els.previewTarget.textContent = els.targetUrl.value.trim() || "輸入長網址後即可建立可追蹤短網址。";
  state.currentQrUrl = url;
  els.downloadPreviewQr.disabled = false;
  drawQr(els.previewQr, url);
}

async function loadLinks() {
  els.loadingState.classList.remove("is-hidden");
  els.tableWrap.classList.add("is-hidden");
  els.emptyState.classList.add("is-hidden");
  try {
    const data = await api("/.netlify/functions/list");
    state.links = data.links || [];
    render();
  } catch (error) {
    toast(error.message, "error");
    if (error.message.includes("驗證")) {
      localStorage.removeItem(TOKEN_KEY);
      updateAuthUi();
    }
  } finally {
    els.loadingState.classList.add("is-hidden");
  }
}

async function createLinkFromPayload(payload, includeToken = true) {
  return api("/.netlify/functions/create", {
    method: "POST",
    body: JSON.stringify(payload)
  }, includeToken);
}

async function createPublicLink(event) {
  event.preventDefault();
  setLoading(els.publicCreateButton, true, "產生中...");
  try {
    const code = readOptionalCode(els.publicCode);
    const payload = addOptionalCode({
      targetUrl: els.publicTargetUrl.value.trim(),
      title: els.publicTitle.value.trim(),
      note: els.publicNote.value.trim(),
      enabled: true
    }, code);
    const data = await createLinkFromPayload(payload, false);
    const url = shortUrl(data.link.code);
    state.currentQrUrl = url;
    els.publicResultUrl.textContent = url;
    els.publicResultTarget.textContent = data.link.targetUrl;
    els.publicResult.classList.remove("is-hidden");
    drawQr(els.publicResultQr, url, 220);
    await copyText(url, false);
    toast("短網址已產生，並已複製");
  } catch (error) {
    toast(error.message, "error");
  } finally {
    setLoading(els.publicCreateButton, false);
  }
}

async function createAdminLink(event) {
  event.preventDefault();
  setLoading(els.createButton, true, "建立中...");
  try {
    const code = readOptionalCode(els.code);
    const payload = addOptionalCode({
      targetUrl: els.targetUrl.value.trim(),
      title: els.title.value.trim(),
      note: els.note.value.trim(),
      enabled: els.enabled.checked
    }, code);
    const data = await createLinkFromPayload(payload, true);
    els.createForm.reset();
    els.enabled.checked = true;
    els.code.value = data.link.code;
    updatePreview();
    await loadLinks();
    toast("短網址已建立");
  } catch (error) {
    toast(error.message, "error");
  } finally {
    setLoading(els.createButton, false);
  }
}

async function updateLink(payload, successMessage = "短網址已更新") {
  await api("/.netlify/functions/update", {
    method: "POST",
    body: JSON.stringify(payload)
  });
  await loadLinks();
  toast(successMessage);
}

async function deleteLink(code) {
  const ok = window.confirm(`確定要刪除短碼「${code}」嗎？此操作無法復原。`);
  if (!ok) return;
  await api("/.netlify/functions/delete", {
    method: "POST",
    body: JSON.stringify({ code })
  });
  await loadLinks();
  toast("短網址已刪除");
}

function findLink(code) {
  return state.links.find((link) => link.code === code);
}

async function copyText(text, showToast = true) {
  await navigator.clipboard.writeText(text);
  if (showToast) toast("已複製");
}

function openModal(modal) {
  modal.classList.remove("is-hidden");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal(modal) {
  modal.classList.add("is-hidden");
  modal.setAttribute("aria-hidden", "true");
}

async function openQrModal(code) {
  const url = shortUrl(code);
  els.qrModalUrl.textContent = url;
  state.currentQrUrl = url;
  drawQr(els.modalQr, url, 320);
  openModal(els.qrModal);
}

function openEditModal(code) {
  const link = findLink(code);
  if (!link) return;
  els.editCode.value = link.code;
  els.editTargetUrl.value = link.targetUrl;
  els.editTitle.value = link.title || "";
  els.editNote.value = link.note || "";
  els.editEnabled.checked = Boolean(link.enabled);
  openModal(els.editModal);
}

function downloadQr(target, filename) {
  const canvas = target.querySelector("canvas");
  const image = target.querySelector("img");
  const link = document.createElement("a");
  link.href = canvas ? canvas.toDataURL("image/png") : image?.src;
  if (!link.href) {
    toast("QR Code 尚未產生", "error");
    return;
  }
  link.download = filename;
  link.click();
}

function exportCsv() {
  const headers = ["code", "targetUrl", "title", "note", "createdAt", "updatedAt", "lastClickedAt", "clicks", "enabled", "shortUrl"];
  const rows = state.links.map((link) => headers.map((key) => {
    const value = key === "shortUrl" ? shortUrl(link.code) : link[key];
    return `"${String(value ?? "").replace(/"/g, '""')}"`;
  }).join(","));
  const csv = "\ufeff" + [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `short-links-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

els.tokenForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const token = els.tokenInput.value.trim();
  if (!token) {
    toast("請輸入 ADMIN_TOKEN", "error");
    return;
  }
  setToken(token);
  updateAuthUi();
  await loadLinks();
});

els.logoutButton.addEventListener("click", () => {
  localStorage.removeItem(TOKEN_KEY);
  state.links = [];
  updateAuthUi();
  toast("已登出");
});

els.publicCreateForm.addEventListener("submit", createPublicLink);
els.publicCopyButton.addEventListener("click", () => copyText(els.publicResultUrl.textContent));
els.publicDownloadQrButton.addEventListener("click", () => downloadQr(els.publicResultQr, "short-url-qr.png"));
els.createForm.addEventListener("submit", createAdminLink);

[els.publicCode, els.code].forEach((input) => {
  input.addEventListener("input", () => input.setCustomValidity(""));
});

["input", "change"].forEach((eventName) => {
  els.code.addEventListener(eventName, updatePreview);
  els.targetUrl.addEventListener(eventName, updatePreview);
});

els.searchInput.addEventListener("input", () => {
  state.search = els.searchInput.value;
  renderTable();
});

document.querySelectorAll(".segmented button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".segmented button").forEach((item) => item.classList.remove("is-active"));
    button.classList.add("is-active");
    state.filter = button.dataset.filter;
    renderTable();
  });
});

els.linksTable.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const code = button.dataset.code;
  const link = findLink(code);
  try {
    if (button.dataset.action === "copy") await copyText(shortUrl(code));
    if (button.dataset.action === "qr") await openQrModal(code);
    if (button.dataset.action === "edit") openEditModal(code);
    if (button.dataset.action === "toggle" && link) await updateLink({ code, enabled: !link.enabled }, link.enabled ? "短網址已停用" : "短網址已啟用");
    if (button.dataset.action === "delete") await deleteLink(code);
  } catch (error) {
    toast(error.message, "error");
  }
});

els.editForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setLoading(els.editSaveButton, true, "儲存中...");
  try {
    await updateLink({
      code: els.editCode.value,
      targetUrl: els.editTargetUrl.value.trim(),
      title: els.editTitle.value.trim(),
      note: els.editNote.value.trim(),
      enabled: els.editEnabled.checked
    });
    closeModal(els.editModal);
  } catch (error) {
    toast(error.message, "error");
  } finally {
    setLoading(els.editSaveButton, false);
  }
});

document.querySelectorAll("[data-close-modal]").forEach((button) => {
  button.addEventListener("click", () => closeModal($(`#${button.dataset.closeModal}`)));
});

[els.qrModal, els.editModal].forEach((modal) => {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal(modal);
  });
});

els.downloadPreviewQr.addEventListener("click", () => downloadQr(els.previewQr, "short-url-qr.png"));
els.downloadModalQr.addEventListener("click", () => downloadQr(els.modalQr, "short-url-qr.png"));
els.exportCsvButton.addEventListener("click", exportCsv);

updateAuthUi();
updatePreview();
if (window.location.pathname.replace(/\/+$/, "") === "/admin" && getToken()) loadLinks();
