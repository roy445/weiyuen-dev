# LOCAL_ADMIN.md — 管理後台只在本機（Local-Only Admin）

> **SUPERSEDED in redesign v7 — the admin is back on the public site behind a hidden login URL + TOTP 2FA; this local-only flow is no longer used.**

> Redesign v6 起，管理後台是**本機限定**：公開網站（Render）上 `/admin`、`/api/admin/*`、`/api/auth/login` 全部回 404，頁尾也沒有任何後台連結。Wei 在自己的 Windows 電腦上用本機後台管理網站，後台直接連正式 Supabase 資料庫，所以改的內容會立刻出現在公開網站上。

## 為什麼

- 公開部署上根本不存在後台入口，攻擊者連登入頁都看不到。
- 開關是環境變數 `ADMIN_ENABLED`：只有設為**剛好 `"true"`** 才開啟；沒設、設 `false` 或其他值都是關閉（預設安全）。
- Render 上**不要設定**這個變數（或設 `false`），公開站就永遠是關閉的。

## 本機後台流程（Windows PowerShell）

### 1. 取得最新程式碼

```powershell
cd <你的 weiyuen-dev 資料夾>
git pull origin main
```

第一次：`git clone https://github.com/roy445/weiyuen-dev.git`，再 `cd weiyuen-dev`。

### 2. 設定 `.env.local`

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

填好以下三項（其他照 `.env.example` 的說明）：

| 變數 | 值 |
|---|---|
| `DATABASE_URL` | Supabase **Direct 連線**（port **5432**），`Project Settings → Database → Connection string → URI`，例如 `postgres://postgres:<password>@db.<ref>.supabase.co:5432/postgres?sslmode=require`。**不要用 pooler（6543）跑 migration；後台連線也用 Direct。** |
| `ADMIN_ENABLED` | `true`（只有本機 `.env.local` 這樣設，絕對不要加到 Render） |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` |

> ⚠️ `.env.local` 絕對不要 commit（已在 `.gitignore`）。`ADMIN_ENABLED` 只要出現在本機檔案裡就好。

### 3. 安裝並啟動

```powershell
npm install
npm run dev
```

### 4. 登入

開瀏覽器到 **http://localhost:3000/admin/login**，用原本的管理員帳號密碼登入。

- **不用建立新帳號、不用跑 `/api/auth/init`**：你的管理員帳號已經在正式 Supabase 資料庫裡，本機後台連的就是同一個資料庫，所以直接登入即可。
- 登入後看到的就是正式網站的內容：專案、訊息、訂單、設定（包含網站狀態、聯絡信箱、Demo 連結狀態）全部都是正式資料，改了就直接上線。

## 日常管理都在本機後台做

- 發布／編輯作品：Admin → Projects（改為 Published 才會出現在公開網站）。
- 網站狀態切換（暖機中／維護中／暫時離線）：Admin → Settings → 網站狀態，見 DEPLOY.md §8。
- 作品 Demo 連結狀態（冷卻中／喚醒中／暫時離線）：Admin → Projects → 編輯作品，見 DEPLOY.md §9。
- 訂單邀請、聯絡訊息、AI Import、媒體、SEO 設定：都在本機後台。
- 資料庫結構變更（migration）：一樣在本機對正式 DB 跑 `npm run db:migrate`（`DATABASE_URL` 先設為 Supabase Direct 字串），見 DEPLOY.md §0.4。

## 公開網站上的變化

| 項目 | 以前 | 現在（v6） |
|---|---|---|
| 頁尾「管理後台」連結 | 有 | **已移除**，前台任何地方都沒有後台連結 |
| `https://<公開網域>/admin`、`/admin/login` | 登入頁 | **404**（像不存在一樣） |
| `https://<公開網域>/api/admin/*`、`/api/auth/login` | 未登入回 401 | **404** |
| `https://<公開網域>/api/auth/logout` | 清除登入 cookie | 不變（只清 cookie，無害） |
| 公開功能（首頁、作品、聯絡表單、訂單連結、`/api/health`） | 正常 | **不變，全部正常** |

## 疑難排解

- **本機開 `/admin/login` 也是 404**：檢查 `.env.local` 有 `ADMIN_ENABLED=true`（剛好 `true`，不是 `True`／`1`），然後**重啟 `npm run dev`**（環境變數只在啟動時讀取）。
- **登入失敗**：檢查 `DATABASE_URL` 是不是 Direct 連線（port 5432）且密碼正確；確認 Supabase 專案沒有被暫停（免費專案 7 天無活動會暫停，到 dashboard 按 Resume）。
- **登入後看不到正式資料**：表示 `DATABASE_URL` 連到的不是正式 Supabase，檢查連線字串的 `<ref>` 是否正確。
- **公開網站還是看得到後台**：表示 Render 上被設了 `ADMIN_ENABLED=true`——到 Render dashboard → service → Environment 把它刪掉（或改 `false`）並重新部署。
