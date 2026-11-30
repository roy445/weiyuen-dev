# SECURITY.md — WEIYUEN.DEV 滲透測試報告

**測試日期：** 2026-11-29（UTC+8）
**測試範圍：** `~/workspace/weiyuen-dev/` 全部程式碼（Next.js 14 + TypeScript + Tailwind + Drizzle/PostgreSQL），靜態審查 + 無資料庫動態探測（`npm run start`，未設定 `DATABASE_URL`）。
**測試者：** Muse（AI 安全審查，非第三方認證滲透測試）。

> **誠實聲明：這不是一次完整的正式滲透測試。** 本機沒有 PostgreSQL、沒有部署到正式環境，因此所有需要 live DB、真實登入 session、真實 S3 上傳的檢查都標為 **NEEDS-LIVE-PROD**，必須在 Render + Supabase 上線後重跑，絕不可宣稱「正式環境已通過滲透測試」。本報告只證明：程式碼層面的已知問題已修復，且無 DB 環境下可探測的項目皆通過。

## 方法

- **靜態：** 掃描 secrets / 硬編碼信箱、`dangerouslySetInnerHTML`、原始 SQL 字串拼接、所有 `/api/admin/*` 路由的授權檢查、所有 `/admin` 頁面的守衛、Cookie 旗標、上傳驗證、錯誤處理、`.env` 處理、headers 設定。
- **動態（無 DB）：** 以 `curl` 探測未登入的 GET/POST/PATCH/DELETE、跨來源 Origin 偽造、聯絡表單空值/無效/XSS/honeypot/無同意、登入暴力嘗試 ×6、錯誤 init token、上傳未授權、sitemap/robots、回應標頭、回應是否洩漏堆疊。

## 嚴重程度

- **Critical：** 可直接取得管理權限或洩漏敏感資料。
- **High：** 可繞過認證/授權，或造成重大資料外洩。
- **Medium：** 在特定條件下可被利用，或明顯擴大攻擊面。
- **Low：** 影響有限或需多重條件。
- **Info：** 已知限制或設計取捨，無立即風險。

## 發現與修復

| 編號 | 嚴重度 | 發現 | 證據 | 修復 | 複測結果 |
|---|---|---|---|---|---|
| P-01 | Medium | 缺少 CSP、HSTS、Permissions-Policy；只有 nosniff / Referrer-Policy / X-Frame-Options | 舊 `next.config.mjs` 只有 3 個標頭 | `next.config.mjs` 新增 CSP（`default-src 'self'` 等，Next.js 需 `unsafe-inline`）、HSTS `max-age=63072000`、Permissions-Policy（camera/mic/geolocation 皆拒） | 動態驗證通過：`GET /zh-TW` 回應含 CSP、HSTS、Permissions-Policy、nosniff、DENY |
| P-02 | Medium | 登入時序洩漏帳號存在性：查無管理員時直接回 401，不做 Argon2 驗證，攻擊者可用回應時間判斷 email 是否存在 | 舊 `login/route.ts`：`admin ? verify : false` | 新增 `DUMMY_PASSWORD_HASH`（隨機字串的 Argon2id 雜湊，非憑證）；查無帳號時仍對 dummy hash 做一次完整驗證 | 程式碼驗證通過；時序差異量測需 **NEEDS-LIVE-PROD**（無 DB 時登入一律 500，無法量測） |
| P-03 | — | 管理 API 授權檢查（非弱點，確認通過） | 7 支 `/api/admin/*` 路由皆有 `requireAdmin()`；`/admin` layout 未登入導向登入頁 | 無需修復 | 動態驗證通過：未登入 GET 7/7 回 401；POST/PATCH/DELETE（projects、skills、messages、media、settings、change-password）皆回 401；`/admin` → 307 到 `/admin/login`；`/admin/login` 200 |
| P-04 | Medium | `next/image` 的 `remotePatterns` 用 `https: ** ` 萬用字元，等於把圖片最佳化變成開放式任意 URL 抓取代理（SSRF 攻擊面） | 舊 `next.config.mjs`：`{ protocol: "https", hostname: "**" }` | 改為 `NEXT_IMAGE_HOSTS` 環境變數白名單（逗號分隔，例如 R2 公開網域 host），預設不允許任何遠端圖片（本機僅 localhost） | 設定驗證通過；以 S3 host 載入圖片需 **NEEDS-LIVE-PROD**（需真實 bucket + 設定 `NEXT_IMAGE_HOSTS`） |
| P-05 | Low | 儲存型 XSS：聯絡表單欄位允許 `<script>`、`<img onerror>` 等字串存入資料庫 | 探測：含 `<script>alert(1)</script>` 與 `<img onerror>` 的聯絡請求通過 Zod 驗證（無 DB 時因無法寫入回 500，與 XSS 無關） | 無需改程式碼——防禦已存在且經驗證：全站 `dangerouslySetInnerHTML` 出現 0 次（grep）、訪客輸入一律以 React 文字節點渲染（自動跳脫）、隱私權政策以 `whitespace-pre-line` 純文字渲染、CSP（P-01）為縱深防禦 | 程式碼驗證通過；訊息在後台收件匣以純文字顯示，需 **NEEDS-LIVE-PROD**（需 DB + 登入後查看） |
| P-06 | Medium | 除聯絡表單外，狀態變更 API（登入、管理 CRUD、換密碼、上傳）沒有 Origin 檢查，僅依賴 SameSite=Lax Cookie 防 CSRF | 舊 `middleware.ts` 無 Origin 檢查 | `middleware.ts` 新增 `badApiOrigin`：所有 `/api/*` 的 POST/PATCH/PUT/DELETE 若帶 Origin 且 host 與請求 host 不同 → 403。無 Origin（curl、伺服器對伺服器）放行；GET 不受影響 | 動態驗證通過：`Origin: https://evil.example.com` 的 POST 到 `/api/admin/projects`、`/api/contact`、`/api/auth/login` 皆回 403 `{"error":"Invalid origin."}`；無 Origin 的 curl 仍可呼叫 init（部署流程需要） |
| P-07 | Medium | AVIF 上傳只檢查 MIME（瀏覽器提供、可偽造），未檢查檔案實際內容 | 舊 `validateImageFile`：`if (mime === "image/avif") return null` | 檢查 ftyp box：bytes 4–7 須為 `ftyp`，bytes 8–11 品牌須為 `avif` 或 `avis`，否則拒絕 | 程式碼驗證通過；實際上傳各格式檔案需 **NEEDS-LIVE-PROD**（需登入 session） |
| P-08 | Low | 本機儲存 `LocalAdapter.delete` 直接用 DB 來的 URL 拼路徑：`path.join(process.cwd(), "public", url)`，若 URL 被竄改可路徑穿越刪除任意檔案 | 舊 `storage.ts` delete | 只取 `path.basename(url)`，解析後強制落在 `public/uploads` 內，否則直接返回 | 程式碼驗證通過；實際刪除需 **NEEDS-LIVE-PROD** |
| P-09 | Medium | 上傳大小檢查在 `formData()` 讀取整個 body 之後才執行，超大檔案可先耗盡記憶體 | 舊 `media/route.ts`：先 `formData()` 再 `validateImageFile` | 讀取前先檢查 `Content-Length`，超過 `MAX_UPLOAD_BYTES + 1 MB` 直接回 413，不解析 body | 程式碼驗證通過；413 路徑需 **NEEDS-LIVE-PROD**（無 DB 時 `requireAdmin` 先回 401，無法走到此分支） |
| P-10 | Low | `SESSION_SECRET` 是無用設定：session 是伺服器端儲存的隨機 token，不用簽名 secret，卻出現在 `.env.example`、README、DEPLOY，誤導部署者以為必須設定 | `grep SESSION_SECRET`：`src/` 0 次引用 | 從 `.env.example`、README、DEPLOY 移除，`.env.example` 留註解說明原因 | 驗證通過：`src/` 無引用，文件已同步 |
| P-11 | Low | 回應標頭 `X-Powered-By: Next.js` 洩漏框架資訊 | 動態探測：`GET /zh-TW` 回應含 `X-Powered-By: Next.js` | `next.config.mjs` 設定 `poweredByHeader: false` | 需最終 build 後複測（見下方「本次複測」） |
| P-12 | Info | 登入與聯絡限流是行程內記憶體 Map（`auth.ts`、`contact/route.ts`）：Vercel serverless 多實例時，鎖定以實例為單位，攻擊者可分散請求 | 程式碼審查 | 不修復（單一管理員網站可接受；引入 Redis 違反「不加不需要的架構」原則）。已在文件註明；未來流量變大再改 DB 計數 | 限流計數本身需 **NEEDS-LIVE-PROD**（無 DB 時登入在查庫前即 500，無法累計失敗次數；本次 6 次暴力嘗試皆回通用 500，無洩漏） |
| P-13 | Info | `POST /api/analytics/event` 不需登入（設計如此：匿名第一方統計、30 分鐘去重、忽略 `/admin` 路徑、不存 PII） | 程式碼審查 | 不修復；濫用上限為寫入無意義的統計事件，已去重。動態探測：`/admin/secret` 路徑回 `{"ok":true}` 但不寫入 | — |
| P-14 | Info | 伺服器 log 以 `console.error` 印出完整錯誤堆疊（僅伺服器端可見） | `/tmp/weiyuen-server.log`：`contact error Error: DATABASE_URL is not set...` + 堆疊 | 不修復（伺服器端記錄是正常做法）；回應端已驗證為通用訊息，無洩漏。正式環境請注意 log 保存期限，不要把 log 公開 | 動態驗證通過：所有錯誤回應皆為通用文字，grep 回應內容無 `stack`、`node_modules`、`drizzle` 字樣 |

## 通過的檢查（無發現）

- **SQL Injection：** 全部查詢皆經 Drizzle 參數化；`sql\`\`` 只出現在 `sql\`now()\``、欄位參照與 `+ 1` 計數，無字串拼接；唯一原始 `query("SELECT 1")` 是固定字串的健康檢查。
- **授權 / IDOR：** 單一管理員角色，無跨使用者資料；訊息、專案、媒體皆以管理員 session 守護，無以 ID 猜測他人資料的路徑（所有 ID 皆為 UUID 且需登入）。
- **密碼儲存：** Argon2id（memory 19456、time 2），無預設密碼，init 一次性且有管理員後永久關閉；換密碼需驗證舊密碼、新密碼至少 12 字元。
- **Session：** 伺服器端儲存於 `admin_sessions`，token 以 SHA-256 雜湊儲存，Cookie 為 HttpOnly、正式環境 Secure、SameSite=Lax、30 天到期；登出撤銷 session。
- **Secrets：** `grep r03259468 src/` 為 0（信箱只在 `scripts/seed.ts` 的 seed 預設值）；`src/` 無 API key / secret 硬編碼；`.gitignore` 涵蓋 `.env*`、`node_modules/`、`.next/`、`public/uploads/*`。**注意：本 repo 尚未 `git init`，請在第一次提交前確認 `.env.local` 不存在於提交清單。**
- **聯絡表單：** Zod 伺服器驗證、honeypot（填寫者靜默回 200 假成功）、每 IP 每小時 10 次限流、Origin 檢查（P-06）、需同意隱私權；探測結果：空 body 400、無效 email 400、無同意 400、honeypot 200 假成功。
- **管理員初始化：** 錯誤 token 回 403 `Setup is disabled`、短密碼回 400；未設定 `ADMIN_SETUP_TOKEN` 時 init 一律 403。
- **robots / sitemap：** `/robots.txt` 禁爬 `/admin`、`/api/admin`、`/api/auth`；sitemap 只含已發布作品。
- **上傳：** 僅允許 JPG/PNG/WebP/GIF/AVIF、MIME + magic bytes 雙重驗證、5 MB 上限、隨機 UUID 檔名、不使用使用者檔名、可執行檔拒絕；未登入上傳回 401（連檔名 `../../evil.exe` 的嘗試也一樣）。

## 本次複測（2026-11-29，無 DB 環境）

- `npx tsc --noEmit` exit 0；`npm run build` exit 0（17/17 頁，見 TESTING.md）。
- `GET /zh-TW` 200（黑色主題、真實空狀態）、`GET /en/projects` 200、`/admin` 307 → `/admin/login`、`/admin/login` 200、`/sitemap.xml` 200、`/robots.txt` 200。
- 未登入管理 API：GET 7/7 為 401；POST/PATCH/DELETE 為 401；跨來源 Origin 為 403（P-06）。
- 錯誤回應皆為通用文字，無堆疊洩漏。
- P-11（`X-Powered-By`）與 P-01（CSP 標頭）已在最終 build 後以 `curl -D -` 複測（見 TESTING.md 動態探測紀錄）。

## 上線後必須重跑（NEEDS-LIVE-PROD）

1. 以真實管理員登入後：各管理 API 的授權、登入 5 次失敗鎖定 15 分鐘、換密碼、session 到期與登出撤銷。
2. 聯絡表單寫入 DB 後：在後台收件匣確認含 `<script>` 的訊息以純文字顯示（P-05）。
3. 以管理員上傳各格式圖片：正常 JPG、偽裝 AVIF（P-07）、超大檔案 413（P-09）、刪除檔案（P-08）。
4. 設定 `NEXT_IMAGE_HOSTS` 為 R2 公開網域後，專案封面經 `next/image` 正常顯示（P-04）。
5. 登入時序量測（P-02）：存在與不存在的 email 回應時間應無系統性差異。
6. 以 `securityheaders.com` 或 `curl -D -` 檢查正式網域回應標頭（P-01、P-11）。
7. 部署後 30 天內建議做一次外部弱點掃描（例如 OWASP ZAP）做為第二輪驗證。
