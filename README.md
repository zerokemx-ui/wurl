# 內部短網址管理工具

這是一個部署在 Netlify 的內部自用短網址管理工具。前台使用純 HTML、CSS、JavaScript，API 使用 Netlify Functions，資料使用 Netlify site-scoped Blobs 儲存。

## 功能

- 前台可直接輸入長網址並產生短網址
- 後台可編輯、啟用、停用、刪除短網址
- 支援自訂短碼，未填時自動產生 6 位英數短碼
- 記錄標題、備註、建立時間、點擊次數、最後點擊時間
- 302 短網址轉址
- 後台管理 API 使用 `ADMIN_TOKEN` 驗證
- 搜尋、狀態篩選、CSV 匯出
- 產生、預覽、下載 QR Code PNG

## 安裝

```bash
npm install
```

## 本機測試

建立本機環境變數：

```bash
$env:ADMIN_TOKEN="your-secret-token"
```

啟動 Netlify Dev：

```bash
npm run dev
```

開啟：

```text
http://localhost:8888
```

前台產生短網址不需要 `ADMIN_TOKEN`。進入 `/admin` 後，在管理頁輸入同一組 `ADMIN_TOKEN` 即可管理連結。

本機若尚未連結 Netlify Site，Functions 會改用 `.netlify/blobs-local/short-links` 作為本機測試沙盒。正式部署仍使用 `getStore("short-links")` 的 site-scoped Netlify Blobs。

## API

- `GET /.netlify/functions/list`
- `POST /.netlify/functions/create`
- `POST /.netlify/functions/update`
- `POST /.netlify/functions/delete`
- `/:code` 轉址到原始網址

公開建立短網址不需帶入 `ADMIN_TOKEN`：

```text
POST /.netlify/functions/create
```

列表、修改、刪除等後台管理 API 需帶入 header：

```text
x-admin-token: your-secret-token
```

也支援：

```text
Authorization: Bearer your-secret-token
```

## Netlify 部署

1. 將專案推到 GitHub、GitLab 或 Bitbucket。
2. 在 Netlify 建立新 Site，選擇此 repo。
3. Build command 使用：

```bash
npm run build
```

4. Publish directory 使用：

```text
public
```

5. Functions directory 已在 `netlify.toml` 設定為：

```text
netlify/functions
```

## 設定 ADMIN_TOKEN

在 Netlify 後台：

1. 進入 Site。
2. 前往 `Site configuration`。
3. 進入 `Environment variables`。
4. 新增：

```text
ADMIN_TOKEN=請換成一組夠長的內部管理密碼
```

5. 重新部署。

## Netlify Blobs

此專案使用 `@netlify/blobs` 的 `getStore("short-links")`，屬於 site-scoped Blobs。資料會跨部署保留，不使用 deploy-scoped store。

每個短碼會以 code 作為 key，資料格式如下：

```json
{
  "code": "sn2199",
  "targetUrl": "https://example.com/products/sn2199",
  "title": "SN2199 產品頁",
  "note": "快訊 QR Code 使用",
  "createdAt": "2026-05-27T00:00:00.000Z",
  "updatedAt": "2026-05-27T00:00:00.000Z",
  "lastClickedAt": null,
  "clicks": 0,
  "enabled": true
}
```

## QR Code 套件

前台使用小型 npm 套件 `qrcodejs` 產生 QR Code，建置時會複製到 `public/vendor/qrcode.min.js`：

```bash
npm install
npm run build
```

## 安全限制

- 前台建立短網址不需輸入 `ADMIN_TOKEN`
- 管理頁需輸入 `ADMIN_TOKEN`
- 修改、刪除、列表 API 都會檢查 `ADMIN_TOKEN`
- 轉址不需要 `ADMIN_TOKEN`
- 長網址只允許 `http://` 或 `https://`
- 短碼只允許英文字母、數字、短橫線、底線
- 建立時會防止覆蓋既有短碼
- 不允許 `javascript:`、`data:`、`file:` 等危險網址
