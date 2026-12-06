# DEPLOY.md — En.DEV 上線步驟（Windows PowerShell）

> **主要方案：Render + Supabase（§0）。** Vercel + Neon 是已驗證的替代方案，內容保留在 §A1–§A5。

## 0. 部署到 Render + Supabase（主要方案）

### 0.1 建立 Supabase 專案與資料庫

1. 到 https://supabase.com 註冊並建立一個專案（建議 region 選最接近台灣的，例如 Singapore `ap-southeast-1`）。專案建好後記下 Project URL 與 `ref`（例如 `abcd1234`）。
2. 到 **Project Settings → Database → Connection string → URI**，複製連線字串。
   - **正式環境用 Direct 連線（port 5432）**：`postgres://postgres:<password>@db.<ref>.supabase.co:5432/postgres?sslmode=require`
   - 密碼若含特殊字元（`@`、`#`、`/` 等），用 Supabase 顯示的 URL 編碼字串直接複製，不要手動改。
   - `?sslmode=require` 一定要留著：`pg` 會從它開啟 TLS（已用本機 `pg-connection-string` 驗證，`sslmode=require` 會解析為 TLS 開啟），不需要改程式碼。
   - **Transaction pooler（port 6543）是備選**：`postgres://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require`。只有在連線數不夠時才用；**migration 一律對 Direct 連線（5432）執行**，不要對 pooler 跑 migration。
3. **免費方案限制**：Supabase 免費專案在 7 天無活動後會暫停（paused），要手動在 dashboard 按 Resume 才能恢復；Render 免費 Web Service 在閒置約 15 分鐘後會休眠，第一次喚醒要等幾十秒。§8 的網站狀態機制就是為這種情況準備的。

### 0.2 把 repo 推上 GitHub，Render 用 Blueprint 建立服務

```powershell
# 在本機先確認可以 build
npm install
npm run build
```

1. 把 repo 推上 GitHub（repo 名稱預設 `weiyuen-dev`，公開或私人皆可；Render 讀得到私人 repo，授權時選這個 repo）。
2. 到 https://dashboard.render.com → **New → Blueprint** → 選擇 repo。Render 會讀取 repo 根目錄的 `render.yaml`，建立一個 **Web Service（Node，Free 方案）**：
   - Build：`npm install --include=dev && npm run build`（`--include=dev` 是必須的：Render 以 `NODE_ENV=production` 建置，普通的 `npm install` 會跳過 devDependencies，但建置需要 `typescript`（`@/` 路徑別名）和 `tailwindcss`/`postcss`/`autoprefixer`（CSS）；少了它 build 會以 `Module not found: Can't resolve '@/lib/...'` 失敗，2026-11-30 首次部署就是這樣壞的）
   - Start：`npm start`（`next start` 會自動使用 Render 提供的 `PORT`，不用另外設定）
   - Health check：`GET /api/health`（不查資料庫，服務活著就回 `{"ok":true}`）
   - `render.yaml` 不含任何機密；`sync: false` 的變數要在 Render dashboard 設定（見 0.3）。

### 0.3 在 Render 設定環境變數（service → Environment）

| 變數 | 值 |
|---|---|
| `DATABASE_URL` | Supabase Direct 連線字串（port 5432，`?sslmode=require`） |
| `NEXT_PUBLIC_SITE_URL` | 正式網址，例如 `https://weiyuen-dev.onrender.com`（之後換自訂網域時也要改；見 0.6 注意事項） |
| `NEXT_IMAGE_HOSTS` | `next/image` 允許的遠端圖片 host（逗號分隔），例如 R2 公開網域的 host（`pub-<id>.r2.dev`）。留空則不允許任何遠端圖片；絕對不要設萬用字元（見 SECURITY.md P-04） |
| `ADMIN_SETUP_TOKEN` | 長隨機 token（只用於一次性初始化，之後可刪除） |
| `STORAGE_DRIVER` | `s3`（正式環境；`render.yaml` 已預設 `s3`） |
| `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` / `S3_PUBLIC_BASE_URL` | S3 相容儲存（建議 Cloudflare R2 免費額度）。`S3_REGION` 預設 `ap-southeast-1`；用 R2 時請設為 `auto` |
| `S3_FORCE_PATH_STYLE` | 選填，預設 `false`。只有 endpoint 要求 path-style（例如自架 MinIO、或 Supabase Storage S3 API）時才設 `true` |
| `GITHUB_TOKEN` | 選填，後台 AI Import 用（見 §10）。沒有它只能匯入公開 repo |

選填：`NOTIFY_WEBHOOK_URL`（收到聯絡訊息時通知）、`LOGIN_MAX_ATTEMPTS`、`CONTACT_RATE_LIMIT_PER_HOUR`。

> **正式環境不要用 `STORAGE_DRIVER=local`**：`public/uploads` 會在重新部署時消失。先用 R2（或 Supabase Storage，見 0.6）設定好再上線。`src/lib/storage.ts` 的 S3 介面卡已用 `@aws-sdk/client-s3` 實作（`PutObjectCommand` / `DeleteObjectCommand`，上傳前仍會驗證 MIME + 檔案實際內容、5 MB 上限、隨機安全檔名、可執行檔拒絕）；未設定 S3 環境變數時上傳會明確報錯而非靜默丟檔。`S3_PUBLIC_BASE_URL` 留空時，回傳的公開網址為 `<S3_ENDPOINT>/<S3_BUCKET>/<檔名>`；有設公開網域（例如 R2 的 `https://pub-<id>.r2.dev`）時回傳 `<S3_PUBLIC_BASE_URL>/<檔名>`。

### 0.3a 管理後台在公開網站上，以隱藏登入網址保護（redesign v7）

> 後台在公開網站上，但沒有任何公開入口：頁尾沒有後台連結，登入頁只在 `https://<你的網域>/<ADMIN_LOGIN_PATH>`（`ADMIN_LOGIN_PATH` 是 Render 環境變數裡的長隨機路徑，絕不寫進程式碼），登入 API 只在 `/api/<ADMIN_LOGIN_PATH>/login`。`/admin/login` 與 `/api/auth/login` 已不存在（回 404）。未登入開 `/admin` 回 404（不是重新導向，避免洩漏登入網址）。
>
> - **Render 上設定 `ADMIN_LOGIN_PATH`**（長隨機字串；在 Render dashboard → Environment 設定，`render.yaml` 沒有這個變數）。沒設時，登入頁不存在。
> - 管理員帳號已在正式資料庫裡，直接用該網址登入即可，不用跑 init、不用建新帳號。登入後一樣是 `/admin`。
> - **兩步驟驗證（TOTP，redesign v7）**：第一次登入時（TOTP 未啟用），後台會強制導向 `/admin/totp-setup`——用驗證器 App（Google Authenticator、1Password 等）掃 QR Code、輸入 6 位數驗證碼，通過後會顯示 10 組備用碼，**只顯示一次，請立刻保存**（備用碼每組只能用一次，驗證器遺失時用它登入）。啟用後每次登入都要密碼 + 驗證碼（或備用碼）。**migration 0008（`drizzle/0008_totp_2fa.sql`）必須先在本機對正式 DB 執行**（`npm run db:migrate`，見 §0.4），否則 TOTP 欄位不存在、登入會失敗。
> - **遺失驗證器 + 備用碼時的復原**：用 Supabase dashboard → SQL Editor（資料庫 `weiyuen-dev`）執行以下 SQL，關閉該帳號的 TOTP（把 `<你的管理員 Email>` 換成實際信箱），再重新登入、到 `/admin/totp-setup` 重新設定：
>
>   ```sql
>   UPDATE admins SET totp_enabled = false, totp_secret = NULL WHERE email = '<你的管理員 Email>';
>   DELETE FROM admin_backup_codes WHERE admin_id = (SELECT id FROM admins WHERE email = '<你的管理員 Email>');
>   ```
>
>   備用復原方式：登入後到 `/admin/totp-setup`，用密碼停用 TOTP（需要知道密碼）。
> - 因此下面 §0.4 步驟 3–4（建立管理員、登入 `/admin`）以及 §8／§9／§10 裡「登入 `https://<你的網域>/admin`」的步驟，改為先開隱藏登入網址登入，再進 `/admin` 操作。§0.4 的 migration／seed 步驟不變（本機對正式 DB 執行）。

### 0.4a 訂單系統上線（migration 0004 + 訂單信件）

> **部署新版程式碼後，正式 DB 必須先套用 migration 0004，訂單系統才會運作。** 在本機對正式 DB 執行一次（`DATABASE_URL` 先設為 Supabase Direct 字串）：
>
> ```powershell
> $env:DATABASE_URL=<redacted>
> npm run db:migrate
> npm run seed   # 補上 order_link_expiry_days（預設 7 天）與 order_email_from 兩個設定鍵；重跑不會覆寫已改過的值
> ```
>
> 未套用 migration 時，訂單頁會顯示「連結無效」（不會崩潰），管理後台訂單 API 會回 500 通用錯誤。Supabase SQL Editor 備援檔（`weiyuen-dev-supabase-part*.sql`）是舊版 seed 產生的，**不含** 0004 的 `orders` / `order_messages` 表——不要用它重建訂單表，務必用 `npm run db:migrate`。
>
> 訂單信件（邀請信、送出通知、客戶更新信）走 Gmail SMTP（nodemailer），需在 Render 設定 `SMTP_HOST=smtp.gmail.com`、`SMTP_PORT=587`、`SMTP_USER`（Gmail 信箱）、`SMTP_PASS`（Gmail **應用程式密碼**，不是平常登入用的密碼：先開 Google 兩步驟驗證，再到 myaccount.google.com/apppasswords 建立）、`ORDER_EMAIL_FROM`（寄件者，預設就是 `SMTP_USER`；或在 Admin → Settings → 訂單信件寄件者填寫，環境變數優先）。**未設定時訂單流程仍可正常運作**：邀請連結會顯示在管理後台、送出時仍會通知管理後台與 webhook，只是不寄 Email，介面會明確顯示「未寄出 — 尚未設定 Email 服務」。`SMTP_PASS` 是機密，絕對不要寫進程式碼、文件或對話。

### 0.4 上線後執行 migration、seed、建立管理員（PowerShell）

```powershell
# 1) Migration（本機對正式 DB 執行一次；DATABASE_URL 先設為 Supabase Direct 字串）
$env:DATABASE_URL = "postgres://postgres:<password>@db.<ref>.supabase.co:5432/postgres?sslmode=require"
npm run db:migrate

# 2) Seed（只建立分類、設定、6 個草稿專案與 51 項技能；重跑不會重複或覆寫管理員改過的值）
npm run seed

# 3) 建立第一位管理員（把 <...> 換成你的值；密碼至少 12 字元）
Invoke-RestMethod -Method Post -Uri https://<你的網域>/api/auth/init -ContentType 'application/json' -Body '{"token":"<ADMIN_SETUP_TOKEN>","email":"<你的管理員 Email>","password":"<12+ 字元密碼>"}'

# 4) 開隱藏登入網址 `https://<你的網域>/<ADMIN_LOGIN_PATH>` 登入（見 §0.3a），檢查 Dashboard 數字皆為 0（真實空狀態）
# 5) 到 Admin → Settings 確認公開聯絡 Email（已預設為 Wei 提供的信箱，可修改）、填寫 GitHub 連結（待確認前請留空）
# 6) 到 Admin → Projects 把已確認的專案改為 Published；未確認的維持 Draft
```

### 0.5 驗證與自訂網域

1. 開 `https://<你的服務>.onrender.com`，確認首頁、作品、技能、聯絡表單正常；登入 `/admin` 檢查 Dashboard。
2. 自訂網域：Render dashboard → service → **Settings → Custom Domains** → 加入網域，依指示在 DNS 加 CNAME 指到 `<你的服務>.onrender.com`。Render 會自動發 HTTPS 憑證。**換網域後記得把 `NEXT_PUBLIC_SITE_URL` 改成新網域並重新部署**（見 0.6）。
3. 上線後重跑測試與滲透測試複驗：TESTING.md #17–#26、SECURITY.md 的 NEEDS-LIVE-PROD 項目（live-DB、live-S3、正式環境重測）。

### 0.6 Render + Supabase 注意事項

- **`NEXT_PUBLIC_SITE_URL` 是 build-time 變數**：它會在 `npm run build` 時寫進網頁（sitemap、robots.txt 用）。Render Blueprint 的環境變數在第一次 build 前就已套用，所以第一次部署前先在 dashboard 填好；**之後改網址一定要重新部署（Manual Deploy → Deploy latest commit），否則舊網址會留在 sitemap 裡**。
- **免費額度休眠**：Render 免費 Web Service 閒置約 15 分鐘後休眠，首次喚醒要等幾十秒；Supabase 免費專案 7 天無活動會暫停，要手動 Resume。遇到這種情況用 §8 的網站狀態手動切換告知訪客，不需要改程式碼或重新部署。
- **登入限流是行程內記憶體**（SECURITY.md P-12）：Render 免費方案只有一個實例，所以單一實例內限流正常運作；若日後擴到多實例，鎖定會以實例為單位。
- **儲存**：正式環境不要用 `local`。建議 Cloudflare R2；Supabase Storage 也有 S3 相容 API（endpoint `https://<ref>.storage.supabase.co/storage/v1/s3`，需 `S3_FORCE_PATH_STYLE=true`），但本專案尚未實測，建議先用 R2。
- **備份**：Supabase dashboard → Database → Backups（免費方案每日備份、保留 7 天），重要資料另外用 `pg_dump` 備份（見 §6）。**不要在正式環境執行 `drizzle-kit push` 或重置資料庫**；所有結構變更都走 `npm run db:generate` 產生的 migration。

## A1. 替代方案：建立資料庫（Neon，免費方案）

1. 到 https://neon.tech 註冊並建立一個專案（建議 region 選最接近台灣的，例如 Singapore `ap-southeast-1`）。
2. 建立資料庫 `weiyuen`，複製連線字串，格式例如：
   `postgres://<user>:<password>@<host>/<db>?sslmode=require`
3. **確認免費方案條款**：Neon 免費方案有儲存與運算用量上限，個人作品集通常足夠；若流量成長再評估升級。不要假設任何免費方案可無限商用。

## A2. 替代方案：部署到 Vercel

```powershell
# 在本機先確認可以 build
npm install
npm run build

# 方法 A：把 repo 推上 GitHub，再在 https://vercel.com 匯入（Import Git Repository）
# 方法 B：Vercel CLI
npm i -g vercel
vercel login
vercel --prod
```

## A3. 替代方案：在 Vercel 設定環境變數（Settings → Environment Variables）

必填：

| 變數 | 值 |
|---|---|
| `DATABASE_URL` | Neon 連線字串（`?sslmode=require`） |
| `NEXT_PUBLIC_SITE_URL` | 正式網址，例如 `https://weiyuen.dev` |
| `NEXT_IMAGE_HOSTS` | `next/image` 允許的遠端圖片 host（逗號分隔），例如 R2 公開網域的 host（`pub-<id>.r2.dev`）。留空則不允許任何遠端圖片；絕對不要設萬用字元（見 SECURITY.md P-04） |
| `ADMIN_SETUP_TOKEN` | 長隨機 token（只用於一次性初始化，之後可刪除） |
| `STORAGE_DRIVER` | `s3`（正式環境；見下方） |
| `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` / `S3_PUBLIC_BASE_URL` | S3 相容儲存（建議 Cloudflare R2 免費額度）。`S3_REGION` 預設 `ap-southeast-1`；用 R2 時請設為 `auto` |
| `S3_FORCE_PATH_STYLE` | 選填，預設 `false`。只有 endpoint 要求 path-style（例如自架 MinIO）時才設 `true` |

選填：`NOTIFY_WEBHOOK_URL`（收到聯絡訊息時通知）、`LOGIN_MAX_ATTEMPTS`、`CONTACT_RATE_LIMIT_PER_HOUR`。

> **正式環境不要用 `STORAGE_DRIVER=local`**：`public/uploads` 會在重新部署時消失。先用 R2（或 Supabase Storage）設定好再上線。`src/lib/storage.ts` 的 S3 介面卡已用 `@aws-sdk/client-s3` 實作（`PutObjectCommand` / `DeleteObjectCommand`，上傳前仍會驗證 MIME + 檔案實際內容、5 MB 上限、隨機安全檔名、可執行檔拒絕）；未設定 S3 環境變數時上傳會明確報錯而非靜默丟檔。`S3_PUBLIC_BASE_URL` 留空時，回傳的公開網址為 `<S3_ENDPOINT>/<S3_BUCKET>/<檔名>`；有設公開網域（例如 R2 的 `https://pub-<id>.r2.dev`）時回傳 `<S3_PUBLIC_BASE_URL>/<檔名>`。

## 4. 上線後在正式環境執行（PowerShell）— Vercel 替代方案用（Render 方案見 §0.4，步驟相同，只差 DATABASE_URL 用 Supabase 字串）

```powershell
# 1) Migration（本機對正式 DB 執行一次；DATABASE_URL 先設為 Neon 字串）
$env:DATABASE_URL = "postgres://<user>:<password>@<host>/weiyuen?sslmode=require"
npm run db:migrate

# 2) Seed（只建立分類、設定、6 個草稿專案與 51 項技能；重跑不會重複或覆寫管理員改過的值）
npm run seed

# 3) 建立第一位管理員（把 <...> 換成你的值；密碼至少 12 字元）
Invoke-RestMethod -Method Post -Uri https://<你的網域>/api/auth/init -ContentType 'application/json' -Body '{"token":"<ADMIN_SETUP_TOKEN>","email":"<你的管理員 Email>","password":"<12+ 字元密碼>"}'

# 4) 開隱藏登入網址 `https://<你的網域>/<ADMIN_LOGIN_PATH>` 登入（見 §0.3a），檢查 Dashboard 數字皆為 0（真實空狀態）
# 5) 到 Admin → Settings 確認公開聯絡 Email（已預設為 Wei 提供的信箱，可修改）、填寫 GitHub 連結（待確認前請留空）
# 6) 到 Admin → Projects 把已確認的專案改為 Published；未確認的維持 Draft
```

## A5. 替代方案：網域設定（Vercel）

在 Vercel → Settings → Domains 加入你的網域，依指示設定 DNS（CNAME / A 記錄）。Vercel 會自動發 HTTPS 憑證。

## 6. 備份與還原（PostgreSQL）

```powershell
# 備份（本機，DATABASE_URL 指向正式 DB 時請小心，只讀取）
pg_dump $env:DATABASE_URL -Fc -f weiyuen-backup.dump

# 還原到新資料庫
pg_restore -d "postgres://<user>:<password>@<host>/weiyuen" weiyuen-backup.dump
```

定期備份建議：Supabase 免費方案每日備份、保留 7 天（dashboard → Database → Backups）；Neon 免費方案有分支/還原點功能；重要資料請另外用 `pg_dump` 備份到本機或雲端硬碟。**不要在正式環境執行 `drizzle-kit push` 或重置資料庫**；所有結構變更都走 `npm run db:generate` 產生的 migration。

## 7. 常見問題

- **登入失敗 3 次**：鎖定 30 分鐘（依 IP；密碼與驗證碼失敗共用同一個計數），等候或重啟後再試；不要反覆嘗試。
- **上傳失敗**：檢查 `STORAGE_DRIVER` 與 S3 環境變數；本機 `local` 模式只寫 `public/uploads`。
- **前台看不到專案**：專案必須是 `Published`（或 `In Development` + 勾選公開），Draft / Archived 永遠不公開。
- **Sitemap 沒有專案**：同上，只有公開作品會出現在 `/sitemap.xml`。
- **圖片顯示不出來**：專案封面來自 S3 公開網域時，必須把該網域的 host 加進 `NEXT_IMAGE_HOSTS`（見 §3），否則 `next/image` 會拒絕最佳化遠端圖片。
- **網站狀態切換後沒馬上變**：狀態最多 60 秒快取，稍等一下再重新整理；狀態本身存在資料庫，重跑 seed 不會覆寫你改過的值。

## 8. 網站狀態手動切換（免費額度冷啟動 / 維護時）

Render 免費方案的 Web Service 在閒置約 15 分鐘後會休眠、首次喚醒要等幾十秒；Supabase 免費專案在 7 天無活動後會暫停，要手動 Resume。遇到這種情況，不需要改程式碼或重新部署：

1. 登入 `https://<你的網域>/admin` → **Settings → 網站狀態（手動切換）**。
2. 選狀態並儲存（最多 60 秒內生效）：
   - **暖機中 (warming)**：Render / Supabase 喚醒等待時使用。公開網站頂部出現提示橫幅，其他功能正常。建議自訂訊息寫上預估等待時間，例如「資料庫正在喚醒，約 30 秒後恢復正常。」
   - **維護中 (maintenance)**：部署或改資料庫結構時使用。公開網站改為維護公告頁（含自訂訊息與聯絡信箱）。
   - **暫時離線 (offline)**：免費額度用完、暫時不想對外開放時使用。
   - 恢復後切回 **正常運作 (online)**。
3. **後台永遠可以進入**：狀態切換只影響公開網站，`/admin`、`/api/*` 不受影響，所以永遠可以再切回來。

> 注意：`warming` 只是「告知訪客稍等」的橫幅，不會加速喚醒；若 Render 經常休眠或 Supabase 經常暫停，可考慮升級方案，而非長期掛著暖機橫幅。

## 9. 每個作品的連結狀態（作品網站冷卻時）

上面 §8 的「網站狀態」是整個網站的開關；**每個作品的展示連結還有自己的狀態**，因為每個作品的網站都放在免費主機上，閒置後會冷卻、第一次點開要等暖機。兩個機制都要用，不要混在一起：

1. 先執行 migration（新欄位在 `drizzle/0001_condemned_punisher.sql`）：`npm run db:migrate`。舊資料庫上的既有作品會自動得到 `demo_status = 'online'`。
2. 登入 `https://<你的網域>/admin` → **Projects → 編輯作品 → 作品連結狀態**（新增作品時同一個區塊也有）：
   - **正常 (online)**：預設，Demo 按鈕正常。
   - **冷卻中 (cooling)**：作品網站正在冷卻／剛睡醒。卡片和詳細頁會顯示「冷卻中」徽章與提示「第一次點開可能要等一下下暖機」，連結仍可點。
   - **喚醒中 (waking)**：你剛剛自己點開在喚醒它。顯示「喚醒中」徽章與提示，連結仍可點。
   - **暫時離線 (offline)**：Demo 按鈕變灰不能點，顯示你寫的訊息與聯絡連結。
   - 中英文訊息都可以自訂，留空時顯示預設提示。
3. 沒有填 Demo 網址的作品不會顯示任何連結狀態；改連結狀態不會把草稿作品發布。

> 小提醒：連結狀態是你手動切的，不會自動偵測作品網站是不是真的醒了——點開作品前先自己確認一次，再把狀態改成「喚醒中」或「正常」。

## 10. AI Import（後台用 GitHub 自動產生作品草稿）

**Admin → AI Import**：輸入 GitHub 的 `owner` / `repo`，伺服器讀 GitHub API 後產生草稿提案（名稱、slug、簡介、分類、技術標籤、Demo 連結、README 摘要），你在頁面上檢查、改好，點「建立草稿」才會寫入資料庫（狀態永遠是 Draft，絕不會自動發布）。

1. **建立 GitHub PAT（只需要一次）**：GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token。
   - Repository access：選 **Only select repositories**，勾選要匯入的 repo（例如 `FLUXKIT`）。
   - Repository permissions：**Contents = Read-only**、**Metadata = Read-only**，其他全部不勾。
   - 到期日建議 90 天（到期後再換一顆）。沒有 PAT 時只能匯入公開 repo，且受 GitHub 未驗證速率限制。
2. **設定環境變數**：本機 `.env.local` 或 Render → service → Environment（Vercel 替代方案則在 Vercel → Settings → Environment Variables）加 `GITHUB_TOKEN=<你的 token>`，然後重新部署／重啟。Token 只存在伺服器，永遠不會出現在前端。
3. **使用**：登入後到 **Admin → AI Import**，輸入 owner（例如 `roy445`）與 repo（例如 `FLUXKIT`），點讀取。
   - 私人 repo：提案會提示並把 GitHub 連結留空（公開放連結會讓訪客看到 404）；Demo 連結只在 repo 有設定 homepage 時才帶入。
   - 技術標籤是從 `package.json` 的 dependencies 對照產生的建議值，可以改。
   - 已有相同 slug 或 GitHub 連結的作品會先跳出重複提醒。
   - 錯誤訊息：404 代表 repo 不存在或 token 看不到它；401 代表 token 無效或過期；429 代表 GitHub 速率限制用完，請稍後再試。
4. **建立草稿後**：到 **Admin → Projects → 編輯** 補完整內容（背景、功能、成果等），確認後再手動改為 Published。

> 注意：匯入不會把 repo 的 README 密碼或任何機密寫進網站；提案只顯示 README 前 2000 字供檢查。FLUXKIT 的 README 有預設 Demo/Admin 帳號，公開 Demo 前請先輪換或刪除那些預設帳號。
