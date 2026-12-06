# TESTING.md — 驗收測試對照表

本 VM 沒有 PostgreSQL 伺服器（也沒有 Docker），因此**無法執行任何需要 live DB 的測試**。以下狀態定義：

- **BUILD-VERIFIED**：在 VM 上實際執行通過（`npm install` / `npm run build` / `tsc --noEmit` / `drizzle-kit generate`）。
- **CODE-REVIEWED**：程式碼邏輯已檢查，但未以 live DB 執行。
- **DYNAMIC-VERIFIED**：在 VM 上以 `npm run start`（無 DB）實際以 `curl` 探測通過（未登入、跨來源、表單驗證等不需 DB 的項目）。
- **NEEDS-LIVE-DB**：必須在有 `DATABASE_URL` 的環境（本機 Postgres 或 Supabase）執行後才能勾選。
- **NEEDS-S3**：必須在已設定真實 S3 相容儲存（R2 / S3）的環境執行後才能勾選。
- **NEEDS-LIVE-PROD**：必須在正式部署（Render + Supabase）後重跑（見 SECURITY.md）。
- **NEEDS-GITHUB-TOKEN**：必須在已設定 `GITHUB_TOKEN` 的環境執行後才能勾選。

## 40 項驗收測試

| # | 測試 | 如何執行（DATABASE_URL 設定後） | 狀態 |
|---|---|---|---|
| 1 | 公開訪客可直接瀏覽首頁，不需登入 | 開 `http://localhost:3000/zh-TW` 與 `/en`，確認 Hero、作品、技能、服務皆顯示 | NEEDS-LIVE-DB |
| 2 | 沒有一般會員註冊功能 | 全站搜尋「註冊」入口；`/api/auth/init` 在已有管理員後回 403 | CODE-REVIEWED |
| 3 | 管理員可正常登入（本機限定） | 本機設 `ADMIN_ENABLED=true`（見 LOCAL_ADMIN.md）後先跑 init，再到 `/admin/login` 登入，導向 `/admin`；公開站（未設該變數）`/admin/login` 回 404 | NEEDS-LIVE-DB |
| 4 | 管理員可新增作品 | Admin → Projects → 新增，填 slug/標題，儲存後列表出現 | NEEDS-LIVE-DB |
| 5 | 新作品發布後出現在前台 | 將作品設 Published，開 `/zh-TW/projects` 確認出現 | NEEDS-LIVE-DB |
| 6 | 編輯作品後前台更新 | 改標題/簡介，重新整理前台確認更新（頁面為 force-dynamic，無快取殘留） | NEEDS-LIVE-DB |
| 7 | 取消發布後不再公開 | 改回 Draft，確認前台與 `/sitemap.xml` 皆消失 | NEEDS-LIVE-DB |
| 8 | 專案刪除及封存正常 | 刪除（軟刪除，`deleted_at` 設值）後前台消失；Archived 亦不公開 | NEEDS-LIVE-DB |
| 9 | 聯絡表單真的寫入資料庫 | 前台送出表單，查 `contact_messages` 有一筆，`public_id` 唯一 | NEEDS-LIVE-DB |
| 10 | 後台可讀取合作訊息 | Admin → Messages 看到該筆，可改狀態（未讀/洽談中/完成/封存/垃圾） | NEEDS-LIVE-DB |
| 11 | 圖片可正常上傳及顯示 | Admin → Media 上傳 JPG/PNG，確認回傳 URL 可開；上傳 .exe 被拒 | NEEDS-LIVE-DB |
| 12 | 中英文切換正常 | 導覽列切換 zh-TW/en，URL 為 `/zh-TW/...` / `/en/...`，內容對應 | NEEDS-LIVE-DB |
| 13 | 手機版正常 | 以 390px 寬開啟，確認無橫向捲動、導覽列可收合、卡片不溢出；另確認：輸入框為 16px（iOS 不自動放大）、按鈕手機上 44px 高、漢堡按鈕與手機選單列 44px、頁尾連結 44px、聯絡表單同意勾選框 20px；`html, body` 有 `overflow-x: clip` 安全網 | CODE-REVIEWED（Tailwind mobile-first classes + 上述修正；未以實機測試） |
| 26 | 手機版阿狐寵物不擋內容（右下角） | (a) 以 360px 寬開 `/zh-TW`：阿狐寵物在右下角、較小（64px），對話泡泡不超出視窗寬、不被裁切；(b) 滑到頁尾，確認寵物自動縮成小顆探頭阿狐，頁尾連結與版權行可點、未被遮住；點探頭阿狐可暫時打開，滑離頁尾後恢復；(c) 點收起按鈕，確認縮小且重整後仍維持收起；(d) 有瀏海/ home indicator 的手機確認寵物未被系統列遮住（safe-area insets）；(e) 送出聯絡表單時，確認送出按鈕在畫面底部時可點到（可收起寵物） | SUPERSEDED — redesign v2 (2026-12-06)：寵物已移除，頁尾不再需要 pb-60；不再測試。 |
| 14 | 未授權者無法存取管理 API | 管理開啟（`ADMIN_ENABLED=true`）時未登入 `curl /api/admin/projects`、`POST /api/admin/projects` 應回 401；管理關閉時（公開站預設）皆回 404 | DYNAMIC-VERIFIED（2026-11-29：未登入 GET 7/7 為 401；POST/PATCH/DELETE 皆 401；跨來源 Origin POST 皆 403，見 SECURITY.md P-06；2026-12-06 v6：管理關閉時改回 404，見 LOCAL_ADMIN.md；單元測試 `scripts/admin-gate.test.ts` 46/46 通過） |
| 15 | 登入失敗限制有效 | 同一 IP 連續 5 次錯誤密碼，第 6 次回 429，15 分鐘後解除 | NEEDS-LIVE-DB |
| 16 | 資料庫重連後資料仍在 | 重啟 `next dev` / 重新部署後，作品與訊息仍在（Postgres 持久化） | NEEDS-LIVE-DB |
| 17 | 部署後所有功能正常 | 依 DEPLOY.md 上 Render + Supabase 後重跑 1–15 | NEEDS-LIVE-DB |
| 18 | 管理員可編輯既有作品（編輯頁 + PATCH API） | 登入後到 Admin → Projects 點「編輯」，進 `/admin/projects/<id>/edit`，確認表單已帶入現有標題/簡介/狀態；改中文標題與簡介、改 slug，儲存後回到列表看到新值；開 `/zh-TW/projects/<新 slug>` 確認前台已更新；另測：把一個 Draft 作品只改標題不改狀態，儲存後確認它仍是 Draft、前台仍看不到 | NEEDS-LIVE-DB |
| 19 | S3 上傳真的寫入儲存（非 stub） | Render 設 `STORAGE_DRIVER=s3` 及 `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` / `S3_PUBLIC_BASE_URL`（R2 時 `S3_REGION=auto`），Admin → Media 上傳 JPG，確認回傳 URL 可直接開啟且檔案確實出現在 bucket；再按刪除，確認 bucket 內檔案消失；另測：`STORAGE_DRIVER=s3` 但缺任一 S3 變數時上傳應明確報錯（500，提示缺少設定），且檔案不會靜默遺失 | NEEDS-S3（需真實 S3 相容儲存；本機可用 `STORAGE_DRIVER=local` 測上傳流程，但不等於 S3 測試） |
| 20 | 手動網站狀態切換（online / warming / maintenance / offline） | 登入後到 Admin → Settings → 網站狀態：(a) 切 `warming` 並填中文自訂訊息，開 `/zh-TW` 確認頂部出現暖機橫幅與自訂訊息，其他頁面正常；切英文確認顯示英文訊息（未填時顯示預設文字）；(b) 切 `maintenance`，開 `/zh-TW`、`/en/projects`、`/zh-TW/contact` 確認皆為維護公告頁（含自訂訊息與聯絡信箱），同時 `/admin`、`/admin/login` 在本機（`ADMIN_ENABLED=true`）仍可正常進入，登出再登入正常；(c) 切 `offline`，確認公開頁為暫時離線公告頁，後台仍可進入；(d) 切回 `online`，確認公開網站恢復；(e) 另測：非法值（如 `banana`）直接呼叫 `POST /api/admin/settings` 應回 400；(f) 重跑 `npm run seed` 後確認狀態未被重設回 online | NEEDS-LIVE-DB（狀態讀寫皆經 `site_settings`；無 DB 時前台預設 online、後台控制項載入後顯示預設值——已於無 DB 煙霧測試確認頁面不崩潰） |
| 21 | 每個作品的 Demo 連結狀態（online / cooling / waking / offline） | (a) 先跑 `npm run db:migrate`，確認 migration `drizzle/0001_condemned_punisher.sql` 已套用（`projects` 表有 `demo_status`、`demo_status_message_zh`、`demo_status_message_en` 欄位，既有作品預設 `online`）；(b) 挑一個有 Demo 網址的已發布作品，到 Admin → Projects → 編輯 → 作品連結狀態，切 `cooling` 並填中文自訂訊息，儲存後開 `/zh-TW/projects` 確認該作品卡片出現「冷卻中」徽章與訊息，開詳細頁確認 Demo 連結仍可點、旁邊有徽章與提示；切英文確認顯示英文訊息（未填時顯示預設文字）；(c) 切 `waking`，確認顯示「喚醒中」徽章與提示；(d) 切 `offline`，確認卡片與詳細頁的 Demo 按鈕變灰不能點，顯示訊息與聯絡連結，GitHub 連結（若有）仍正常；(e) 切回 `online`，確認徽章與提示消失、Demo 按鈕恢復正常；(f) 另測：把 Demo 網址留空的作品切 `cooling`，確認前台不顯示任何連結狀態徽章；(g) 另測：非法值（如 `banana`）直接呼叫 `PATCH /api/admin/projects` 應回 400；(h) 另測：把一個 Draft 作品只改連結狀態不改發布狀態，儲存後確認它仍是 Draft、前台仍看不到；(i) 另測：確認整站狀態（Settings → 網站狀態）未被改動，兩種機制獨立運作 | NEEDS-LIVE-DB（連結狀態讀寫皆經 `projects` 表；migration 已由 `drizzle-kit generate` 產生並經 build 驗證，但套用與前台顯示需 live DB） |
| 22 | AI Import 從 GitHub 產生作品草稿（不自動發布） | (a) 先跑 `npm run db:migrate`（確認 migration `drizzle/0002_lucky_pepper_potts.sql` 已套用；該檔已改為交易安全寫法，不需手動 psql）；(b) 管理開啟時未登入 `POST /api/admin/ai-import` 應回 401，`GET /admin/ai-import` 導向 `/admin/login`；管理關閉時兩者皆回 404；(c) 不設 `GITHUB_TOKEN` 時匯入公開 repo（例如 `roy445/StudyNova`）應成功回提案、技術標籤來自 package.json、README 摘要為前 2000 字；(d) 匯入不存在的 repo 應回 404「不存在或無權限」；(e) 設好 `GITHUB_TOKEN`（fine-grained，Contents + Metadata 唯讀）後匯入私人 repo `roy445/FLUXKIT` 應成功，提案顯示私人 repo 警告、GitHub 連結為空、Demo 連結為 repo homepage；(f) 在頁面改 slug/簡介後點「建立草稿」，確認 Admin → Projects 出現該草稿、狀態為 Draft、前台看不到；(g) 再匯入一次相同 repo，確認跳出重複提醒；(h) 確認回應與頁面皆不含 token 或任何密碼；(i) 檢查 `admin_activity_logs` 有 `ai_import_proposal` 紀錄 | NEEDS-LIVE-DB / NEEDS-GITHUB-TOKEN（未登入 401 與頁面導向已於無 DB 煙霧測試確認；GitHub 讀取需 token 與網路） |
| 23 | 英文版全站零中文（選英文後不能有任何中文） | (a) 先跑 `npm run db:migrate` + `npm run seed`；(b) 用 `curl` 抓 `/en`、`/en/about`、`/en/projects`、`/en/skills`、`/en/services`、`/en/contact`、`/en/privacy` 與每個已發布作品的 `/en/projects/<slug>`，對回應全文 grep CJK 範圍（`[\u4e00-\u9fff]`），計數必須為 0——包含導覽列語言切換（應顯示 EN / ZH，不可出現「中文」）、頁尾、空狀態、`<html lang="en">`、title/description；(c) 切換到中文確認 `/zh-TW` 各頁仍正常顯示中文；(d) 檢查技能頁：中文名稱的技能（如「會員驗證與權限管理」）在英文版顯示英文名；(e) 在 Admin → About 只填中文 bio、Admin → Settings 隱私權政策只填中文，確認英文版前台顯示預設英文文字、不出現中文（不跨語 fallback）；(f) 以英文版送出錯誤的聯絡表單（如無效 email），確認錯誤訊息為英文 | NEEDS-LIVE-DB（無 DB 時空狀態頁已於煙霧測試以 CJK grep 確認 0；有資料的頁面需 live DB） |
| 24 | 阿狐右下角寵物（介紹 Wei、推薦真實內容） | 開 `/zh-TW` 與 `/en`，確認右下角有阿狐寵物：阿狐預設靜止不動（不漂浮、不眨眼、不揮手、不搖晃；2026-12-01 起僅點擊/Enter/Space 才跳一下慶祝）、對話泡泡每約 7 秒換一句介紹 Wei（學生獨立開發者、Full-Stack & AI Developer、"Building Ideas Into Real Products"）或推薦真實頁面（作品集/技術能力/關於我/聯絡我）；(b) 點阿狐，確認它開心跳一下並換一句；(c) 點收起按鈕，確認縮成小顆探頭阿狐，重整後仍維持收起，再點一次恢復；(d) 確認推薦的作品連結只包含已發布作品（FLUXKIT 為草稿時絕不出現）；(e) 手機 390px 寬確認不遮住送出按鈕等 CTA，可收起；(f) 開啟系統減動效（prefers-reduced-motion）確認動畫靜止 | SUPERSEDED — redesign v2 (2026-12-06)：阿狐退場，寵物已移除；不再測試。 |
| 25 | 技能英文名稱（`skills.name_en`，migration 0003） | (a) 先跑 `npm run db:migrate`，確認 `skills` 表有 `name_en` 欄位（migration `drizzle/0003_petite_karen_page.sql`，單純 `ADD COLUMN`，交易安全）；(b) 跑 `npm run seed`，確認 15 個中文名稱技能都有 `name_en`（如「會員驗證與權限管理」→ "Membership Auth & Permissions"）；重跑 seed 確認不重複、已存在者補填 `name_en`；(c) Admin → Skills 新增技能時填英文名稱，確認英文版技能頁顯示該英文名；(d) 另測：新增技能不填英文名且中文名含中文時，英文版該技能不顯示名稱（不出現中文） | NEEDS-LIVE-DB |
| 27 | 動畫更豐富、順滑且專業 | 開 `/zh-TW` 與 `/en`：標題解碼動畫、卡片群依序淡入（Reveal，內容預設可見、永不預藏）、Hero 視差、磁吸按鈕、卡片 spotlight、頂部捲動進度條、技能 3D 雲（可暫停）；開啟系統減動效（prefers-reduced-motion）確認所有動畫靜止、內容全部可見；實際捲動測試（滾輪＋觸控拖曳、由上到下、雙語）確認頁面可捲動、無卡住 | CODE-REVIEWED + 本地實測待補（2026-12-06 redesign v2：本地 Playwright 1440/390 × zh/en 捲動＋截圖驗證進行中） |
| 28 | 阿狐更可愛、符合 Demo 風格 | 對照 preview demo 的阿狐插畫：repo 與 preview 渲染同一組 PNG 阿狐（`public/mascot/aju-*.png`，16 檔：hero/coding/sleep/cheer × default/christmas/halloween/premium）；favicon（`/favicon.svg`）同步更新為狐狸臉；8 種變體（wave/coding/sleeping/happy/thinking/pointing/celebrating/peeking）皆正常；全站無粉色 | SUPERSEDED — redesign v2 (2026-12-06)：阿狐退場，favicon 改為橘色 W. 標記；`public/mascot/*.png` 留在磁碟未引用；全站仍無粉色。 |
| 29 | 字體可愛又專業（全站） | 開 `/zh-TW` 與 `/en`：標題為特粗無襯線展示字體（Archivo 800–900 / Noto Sans TC 900），內文為 Inter，手寫引言與字標為 Caveat；Google Fonts 被擋時仍以系統字體正常顯示（無破版）；英文版 CJK 計數仍為 0 | NEEDS-LIVE-DB（無 DB 時首頁已於煙霧測試確認字體連結與標題字型；有資料的頁面需 live DB） |
| 30 | 主題系統 + 後台切換 + 自動排程 + 季節阿狐 | (a) 登入後到 Admin → Settings → 網站主題：切 `christmas`，開 `/zh-TW` 確認深綠底＋聖誕綠重點色、蔓越莓紅點綴、雪花與燈串；切 `halloween` 確認深紫夜色底＋南瓜橘重點色、蝙蝠與南瓜；切 `premium` 確認深色石板底＋銅金、按鈕與卡片變方形；切 `gold` 確認深暖棕底、金色主色；切 `red` 確認深紅底、紅色主色；切 `green` 確認深常綠底、綠色主色、金色點綴；金／紅／綠三者皆為手動選擇、不參與自動排程（排程清單不含三者）；切回「自動」確認恢復深色橘；(b) 切換主題時 `/admin`、`/admin/login` 永遠可進入，登出再登入正常；(c) 主題自動排程：新增一筆「christmas、今天～明天、啟用」，在手動主題為「自動」時開前台確認顯示聖誕主題；把該筆停用，確認恢復預設；手動選 `halloween` 後確認排程不再覆蓋（手動永遠優先）；(d) 另測：非法值（如 `banana`）直接呼叫 `POST /api/admin/settings` 應回 400；(e) 重跑 `npm run seed` 後確認手動主題與排程未被重設；(f) 另測：系統日期在 10 月時（或改排程日期覆蓋今天）確認萬聖節自動生效，12 月時聖誕節自動生效 | NEEDS-LIVE-DB（主題讀寫皆經 `site_settings`；無 DB 時前台預設 cute、後台控制項載入後顯示預設值——已於無 DB 煙霧測試確認頁面不崩潰；排程邏輯已由單元測試覆蓋） |
| 31 | 優惠公告橫幅（無價格） | (a) 登入後到 Admin → Settings → 優惠公告：勾選顯示、填中文標籤與中英文訊息（不含任何價格或金額），儲存後開 `/zh-TW` 確認頂部出現公告橫幅（標籤＋訊息），開 `/en` 確認顯示英文訊息；(b) 點橫幅的 ×，確認橫幅消失、重整後恢復（僅當次造訪關閉）；(c) 把公告綁定 `christmas` 主題，確認在可愛主題下不顯示、切聖誕主題後顯示；(d) 取消勾選，確認橫幅消失；(e) 全站 grep 價格相關欄位，確認公告流程沒有任何價格/金額欄位或文字 | NEEDS-LIVE-DB（公告讀寫皆經 `site_settings`；無 DB 時橫幅不顯示、前台不崩潰——已於無 DB 煙霧測試確認） |
| 32 | 合作推薦區塊（僅用已核實事實） | 開 `/zh-TW` 與 `/en` 首頁，確認服務區下方出現合作推薦區塊：阿狐 pointing 造型、標題「想找人做網站或 AI 整合嗎？」/ "Need a website or AI integration?"、介紹 Wei 為學生獨立開發者與 Full-Stack & AI Developer、邀請訪客推薦他給需要網站或 AI 整合的人、聯絡 CTA 與公開信箱 r03259468@gmail.com；(b) 確認區塊內沒有客戶、數據、見證、年資或證照等未經核實的內容；(c) 點聯絡 CTA 確認進 `/contact`；(d) 英文版該區塊 CJK 計數為 0 | NEEDS-LIVE-DB（無 DB 時首頁已於煙霧測試確認推薦區塊出現且含正確文字；信箱為 seed 預設值） |
| 33 | 訂單邀請建立與寄信（管理後台） | (a) 先跑 `npm run db:migrate`，確認 migration `drizzle/0004_order_system.sql` 已套用（`orders` / `order_messages` 表存在，`orders.token_hash` 唯一）；再跑 `npm run seed`，確認 `order_link_expiry_days`（預設 7）與 `order_email_from` 已補上，重跑不覆寫；(b) 登入後到 Admin → Orders 建立邀請（姓名/Email/類型），確認回傳一次性連結、列表出現該訂單（狀態 invited、到期日正確）；(c) 未設定 SMTP（`SMTP_USER` / `SMTP_PASS`）時建立邀請，確認流程仍成功、介面明確顯示「未寄出 — 尚未設定 Email 服務」、不崩潰；設定好 Gmail SMTP（`SMTP_USER` + 應用程式密碼 `SMTP_PASS`，`ORDER_EMAIL_FROM` 預設為 `SMTP_USER`）後再建一筆，確認客戶收到黃橘品牌邀請信（主旨正確、含連結與到期日、無任何價格文字）；(d) 從 Admin → Messages 點某則訊息的「建立邀請」，確認訂單表單已帶入該聯絡人姓名/Email；(e) 管理開啟時未登入 `GET /api/admin/orders`、`POST /api/admin/orders` 皆回 401，`/admin/orders` 導向 `/admin/login`；管理關閉時皆回 404 | NEEDS-LIVE-DB（未登入 401 與頁面導向已於無 DB 煙霧測試確認；建立邀請與寄信需 live DB + SMTP 設定） |
| 34 | 訂單公開頁：填寫 → 檢查 → 送出 → 鎖定 | (a) 用邀請連結開 `/zh-TW/order/<token>`，確認表單出現（姓名/Email/專案類型/專案名稱/內容/需求/參考連結/希望完成日期），樣式跟隨當前主題、手機 360px 無橫向溢出、輸入框 16px、按鈕 44px；(b) 填寫後點送出，確認先出現檢查畫面（全部內容一覽），點「回去修改」可改、點「確認送出」才送出；(c) 送出後看到 ✓ 勾勾＋謝謝畫面（無吉祥物）；(d) 再開同一連結，確認為鎖定唯讀檢視（內容不可改、顯示「已送出」狀態）；(e) 直接呼叫 `POST /api/order/<token>` 再送一次，確認回 409；(f) 開 `/en/order/<token>` 確認英文版 CJK 為 0、無 `[object Object]`；(g) 訂單頁顯示兩個合作原則（交付後才付款、可修改但有條件）加上 5 項正式條件全文（見 #39），不出現任何金額 | NEEDS-LIVE-DB（無 DB 時無效 token 已於煙霧測試確認回通用「連結無效」頁；完整流程需 live DB） |
| 39 | 訂單條款最終版（5 項正式條件，Wei 於 2026-11-30 批准） | (a) 用邀請連結開 `/zh-TW/order/<token>`，確認填寫頁下方、檢查畫面、送出後的鎖定檢視頁皆顯示兩個合作原則 + 5 項編號條件（付款於交付後才收、不寫金額；免費修改限 2 回合、限約定範圍；交付後 7 天內提修改；超出範圍視為新訂單；客戶資料錯誤造成的重做不算免費修改）；(b) 切英文確認 5 項條件為英文版全文且 CJK 為 0、無 `[object Object]`；(c) 邀請信（HTML + 純文字）含完整 5 項條款；(d) 後台訂單詳情出現「適用條款」區塊，內容為該訂單語言的 5 項條件；(e) 全站 grep 確認條款流程沒有任何價格/金額欄位或文字；(f) `npx tsx scripts/order-terms.test.ts` 65/65 通過（字典逐字比對、OrderTerms 渲染、邀請信條款、英文 CJK=0、無價格字元） | NEEDS-LIVE-DB（條款文字與渲染已由單元測試覆蓋；有效訂單的填寫/檢查/鎖定頁與邀請信實寄需 live DB + SMTP 設定） |
| 40 | 阿狐季節造型一體化（非貼圖）+ 寵物手機底部距離 | (a) 三種季節造型皆為獨立一體模型，依 2026-12-01 批准的阿狐三視圖定稿：聖誕＝聖誕帽（耳朵從帽子穿出）＋紅圍巾＋紅外套（2 金釦）；萬聖＝巫師帽在兩耳之間（窄錐畫在耳後、橘色帽帶＋金釦）＋黑披風；高級＝黑背心＋白襯衫領＋黑領結＋3 金釦；底版（圓身、尖耳＋奶油內耳、奶油肚與臉頰、小橢圓眼＋單一小亮點、暖橘圍巾、蓬鬆尾巴＋奶油尖端）四季完全相同；PNG 實作（`src/components/Mascot.tsx` 以 plain `<img>` 渲染 `public/mascot/aju-*.png`，與 preview demo 同一組 16 個檔案，2026-12-01 取代 CSS 3D 版）；舊阿橘三視圖（2026-11-30）僅作歷史存檔，不再使用；(a2) 2026-12-01 另修復：.aju-* 樣式與 4 個節慶主題 token 曾被節慶氛圍推送（f4494591）以過期副本覆寫而遺失，於本次狐狸推送（1469069b）一併從 cd871071 還原——該 .aju-* CSS 3D 實作已於 2026-12-01 由 PNG 取代，(a2) 僅為歷史註記；(b) PNG 對應檢查 64/64 變體×季節通過（每個變體×季節皆對應到已存在的 `public/mascot` 檔案：wave→hero、coding→coding、sleeping→sleep、happy/celebrating→cheer、thinking→coding＋靜止「?」泡泡、pointing→hero、peeking→hero；cute/春節/元宵/端午/中秋→default、christmas→christmas、halloween→halloween、premium→`-premium`）；本地 headless Chromium 渲染檢查已於 2026-12-01 通過（hero/cheer/寵物於桌機＋手機皆正確顯示）；逐變體截圖比對與 Render 部署後目視檢查仍待執行；(c) sleeping 在任何季節皆只戴睡帽（不雙帽），外套/披風/背心照穿；(d) 手機上寵物底部距離為 max(4.5rem, safe-area)，三星瀏覽器底欄不再遮住 64px 寵物（2026-11-30 截圖回歸）；(e) 主題排程不動：手動 halloween 優先於自動排程，11/30 自動模式回 cute（單元測試新增「Nov 30 → cute」；30/30 通過）。歷史註記（2026-11-30，舊吉祥物阿橘）：季節造型一體化、底版按三視圖重繪（大圓星星眼＋大片腮紅＋張口微笑＋寬闊雙葉豆芽）、眼睛修正（星星眼半徑 17 → 11、星光縮小、移除額外亮點）皆已完成並經渲染圖目視確認；阿橘已於 2026-12-01 退役，改為阿狐。 | SUPERSEDED — redesign v2 (2026-12-06)：阿狐退場，季節造型與寵物皆已移除；不再測試。 |
| 41 | 關於我最終文案（Wei 於 2026-11-30 提供） | (a) 開 `/zh-TW/about`，確認三段內容皆為 Wei 提供的中文原文：自我介紹（首行「Hi, I'm Wei.」）、開發理念、未來願景，文末結語「Think beyond. Build your ideas.」；(b) 開 `/en/about`，確認三段皆為英文翻譯（無中文，CJK 為 0）、結語同為英文原文、無 `[object Object]`；(c) 後台 Admin → About Me 有「未來願景」中英文欄位可編輯，儲存後前台即顯示；(d) `npx tsx scripts/about-copy.test.ts` 88/88 通過（v5：文案擴寫後 60→88；中文逐字比對、英文 CJK=0、Vision 欄位與 seed 遷移邏輯）；(e) 重跑 `npm run seed`，確認已由管理員改過的 bio/philosophy 不被覆寫（僅仍為舊預設值者升級為新文案），`vision` 只在不存在時補上 | NEEDS-LIVE-DB（文案文字與結構已由單元測試覆蓋；有資料的 About 頁渲染、seed 遷移實跑、後台儲存需 live DB） |
| 42 | 主題系統與節慶裝飾已移除（2026-12-06，redesign v3） | (a) 前台永遠是單一深色高級設計，無 `data-theme` 屬性、無主題切換、無自動排程；聖誕雪花／燈串、萬聖月亮／南瓜／蝙蝠／蛛網皆不再出現；(b) 限時神秘代碼仍已移除（Wei 2026-12-01：「WEIYUEN-DEV不用出現隱藏代碼」）：`src/lib/festival-code.ts` 與 `src/components/FestivalCodeLayer.tsx` 已刪除，locale layout 不再渲染代碼層，全站 grep 無殘留；(c) 後台 Settings 不再有主題／排程控制，優惠公告不再綁定主題；(d) 無任何文案改動、英文版 CJK 為 0；(e) `npx tsx scripts/theme.test.ts` 與 `npx tsx scripts/festival.test.ts` 通過（移除負向檢查） | NEEDS-LIVE-DB（部署後目視確認前台無主題切換、無節慶裝飾、後台 Settings 無主題控制；單元測試已覆蓋邏輯與接線） |
| 35 | 訂單連結安全：無效 / 過期 / 猜測 / 重新產生 | (a) 亂打一個 token 開訂單頁，確認顯示通用「連結無效」，不洩漏任何訂單資料；`GET /api/order/<亂 token>` 回 404 通用訊息；(b) 建一個效期 1 天的邀請、等過期（或改 DB 的 `expires_at` 為過去），開連結確認顯示過期公告、POST 回 409；(c) 用已送出訂單的連結確認仍可看鎖定檢視（不受過期影響）；(d) 在 Admin → 訂單詳情點「重新產生連結」，確認舊連結立即失效（開舊連結顯示無效）、新連結可用、客戶收到新邀請信；(e) 檢查 DB：`orders.token_hash` 為 SHA-256（64 字元 hex），原始 token 不存在於 DB、log 或任何回應中 | NEEDS-LIVE-DB（無效 token 已於無 DB 煙霧測試確認；過期/重產生需 live DB） |
| 36 | 管理員訂單管理：日期、狀態、寫信、內部備註 | (a) 客戶送出後，Wei 收到通知（管理後台訂單列表出現已送出訂單；有設 SMTP 時公開聯絡信箱收到通知信）；(b) 到訂單詳情填開始日期與預計完成日期，儲存後客戶開鎖定檢視頁可看到兩個日期；(c) 狀態依序切 submitted → in_progress → delivered → completed，確認每步皆可、跳級（如 submitted → delivered）與後退（如 delivered → in_progress）皆被拒（API 回 409）；(d) 在訂單頁寫信給客戶（主旨+內容、勾選附上日期與狀態），確認客戶收到信（黃橘品牌、含日期與狀態、無價格文字）、訂單活動紀錄出現該信；未設 SMTP 時確認介面顯示未寄出、訊息仍記錄在案；(e) 內部備註只在後台可見，客戶鎖定檢視頁絕不出現；(f) 嘗試用 PATCH 改客戶填寫的內容（如 description），確認 API 拒絕或忽略（客戶欄位不在更新 schema 內）；(g) 含 `<script>` 的訂單內容在後台與客戶頁皆以純文字顯示 | NEEDS-LIVE-DB（狀態機已由單元測試覆蓋；其餘需 live DB + 登入 + SMTP 設定） |
| 37 | 訂單信件服務未設定時的優雅降級 | 不設 SMTP（`SMTP_USER` / `SMTP_PASS` / `ORDER_EMAIL_FROM`）：(a) 建立邀請、客戶送出、管理員寫信皆不崩潰；(b) 介面明確顯示信件未寄出（原因為 provider 未設定），訂單活動紀錄標示 email 未寄出；(c) 管理後台訂單列表仍即時出現新送出的訂單（不依賴 Email）；(d) 設定好 Gmail SMTP 後重試，確認信件可寄出 | NEEDS-LIVE-DB（未設 provider 時建立邀請的降級行為需 live DB 驗證；無 DB 時訂單 API 在查庫後回 500 通用錯誤） |
| 38 | 訂單系統英文版零中文 + 無價格 | (a) 用 `curl` 抓 `/en/order/<有效 token>`（填寫頁、檢查頁、鎖定檢視頁）與邀請信英文版全文，對回應 grep CJK 範圍（`[\u4e00-\u9fff]`），計數必須為 0（包含按鈕、狀態標籤、合作原則）；(b) 全站 grep 訂單相關程式碼、表單、信件範本，確認沒有任何價格/金額欄位或文字（只有註解寫明「無價格」）；(c) 切換到中文確認 `/zh-TW/order/<token>` 各狀態頁仍正常顯示中文 | NEEDS-LIVE-DB（無 DB 時無效 token 的英文頁已於煙霧測試確認 CJK=0；有效訂單頁面需 live DB） |

## Build 驗證（已在 VM 執行）

```powershell
npm install
npm run build
npm run typecheck
npm run db:generate
```

結果記錄於交付報告（build 輸出尾段）。`drizzle-kit generate` 不需要 live DB；`db:migrate`、`seed` 與上述 NEEDS-LIVE-DB 測試需要 `DATABASE_URL`。

### 無 DB 運行煙霧測試（已在 VM 執行，`npm run start`，無 DATABASE_URL）

- `GET /zh-TW` → 200，顯示品牌與真實空狀態「目前還沒有已發布的作品」（2026-11-29 黑色主題改版後複測仍為 200；回應標頭含 CSP、HSTS、Permissions-Policy、X-Frame-Options DENY，且無 `X-Powered-By`）
- 渲染文字檢查（2026-11-30 回歸，見下方；2026-12-06 redesign v2 起阿狐已退場，首頁不再含任何吉祥物文字）：狀態碼 200 不夠，必須檢查 HTML 內文。`[object Object]` 在任何頁面都必須是 0 次；`/zh-TW` 須含「En.DEV」「把想法做成真正的產品」，`/en` 須含 "Building Ideas Into Real Products." 且 CJK 字元為 0；全站不得出現「阿狐」/ A-Hu。原因：`MASCOT_NAME` 原本定義在 client 元件 `Mascot.tsx`，Server Component 匯入時拿到的是 client-reference 代理空物件，模板字串便印出 `[object Object]`；已將常數移至 `src/lib/mascot.ts`（無 `"use client"`），首頁、頁尾、管理後台、PetWidget 一律從該處匯入。
- `GET /en/projects` → 200；`GET /admin/login` → 200（無重導迴圈，僅限本機 `ADMIN_ENABLED=true`；公開設定下回 404，見 LOCAL_ADMIN.md）
- `GET /admin` 未登入 → 307 導向 `/admin/login`（僅限管理開啟時；關閉時回 404）
- `GET /api/admin/projects` 未登入 → 401 `{"error":"Unauthorized."}`（僅限管理開啟時；關閉時回 404）；2026-11-29 擴大探測：未登入 GET 7 支管理 API 皆 401；POST/PATCH/DELETE 皆 401；帶 `Origin: https://evil.example.com` 的 POST 到 `/api/admin/projects`、`/api/contact` 皆 403（見 SECURITY.md P-06）；`/api/auth/login` 自 2026-11-30 起豁免 Origin 檢查（手機 App 內建瀏覽器送 `Origin: null` 會擋住本人登入）
- `POST /api/contact` 空 body → 400、無效 email → 400、無同意 → 400；honeypot 填寫 → 200 假成功 `{"ok":true,"id":"received"}`；含 `<script>` / `<img onerror>` 的請求通過驗證（以純文字儲存，見 SECURITY.md P-05），無 DB 時因無法寫入回 500 通用錯誤（不洩漏堆疊）
- `POST /api/auth/login` 管理關閉時 → 404（閘門先於 DB 檢查）；管理開啟、無 DB 時 → 500 通用錯誤（不洩漏堆疊）；連續 6 次錯誤登入皆 500（無 DB 時限流計數無法累計，需 NEEDS-LIVE-PROD）；`POST /api/auth/init` 錯誤 token → 403、短密碼 → 400
- 未登入 `POST /api/admin/media`（檔名 `../../evil.exe`）→ 401（管理開啟時；關閉時 404）
- `GET /sitemap.xml` → 200；`GET /robots.txt` → 200（禁爬 /admin、/api/admin、/api/auth）
- 公開聯絡信箱：HTML 原始碼中出現 0 次硬編碼信箱（只存在於 `scripts/seed.ts` 的 seed 預設值，寫入 `site_settings.contact_email` 後由前台讀取；重跑 seed 不會覆寫管理員已修改的值）
- 網站狀態：無 DB 時前台預設 `online`（無橫幅、無公告頁、不崩潰）；`GET /api/admin/settings` 未登入 → 401（管理開啟時；關閉時 404）
- 主題已移除（2026-12-06，redesign v3）：整站主題系統刪除 — 無 `data-theme` 屬性、無主題切換、無自動排程、無節慶裝飾；前台永遠是單一深色高級設計（`#0E0E11` + 暖橘 `#FF9F1C`，無粉色 token）。優惠公告預設不顯示、首頁出現合作推薦區塊（含「想找人做網站或 AI 整合嗎？」與公開信箱），且無 `[object Object]`；英文版 CJK 仍為 0。移除由 `npx tsx scripts/theme.test.ts` 與 `npx tsx scripts/festival.test.ts` 的負向檢查覆蓋（見下方）。
- AI Import：`GET /admin/ai-import` 未登入 → 307 導向 `/admin/login`；`POST /api/admin/ai-import` 未登入 → 401（見 TESTING.md #22；管理關閉時兩者皆 404）
- 訂單系統（2026-11-30，見 #33–#38；2026-12-01 寄信服務由 Resend 改為 Gmail SMTP，見 #33/#36/#37）：`GET /zh-TW/order/<43 個 a>` 與 `/en/...` 皆 200 通用「連結無效」頁（0 `[object Object]`、en CJK=0、`<html>`（無 `data-theme` 屬性）、無粉色 token）；`GET /api/order/<無效 token>` 回 404 通用訊息；`POST /api/order/<無效 token>`（有效表單）回 404（修復前因 `getDb()` 在查庫前拋出而回 500，已修正並重測）；跨來源 Origin 回 403；honeypot 回 200 假成功；無效 email 回 400；管理開啟時未登入管理訂單 API（`GET/POST /api/admin/orders`、`PATCH /api/admin/orders/[id]`、`POST .../email`、`POST .../regenerate`）皆回 401，管理頁回 307 → `/admin/login`；管理關閉時皆回 404；`/robots.txt` 含 `Disallow: /*/order/`；單元測試 `npx tsx scripts/order.test.ts` 59/59 通過。未驗證（需 live DB）：過期連結、完整送出流程、鎖定後檢視、檢查畫面、✓ 勾勾成功畫面、管理員建立/重產生/填日期/改狀態/寫信、Gmail SMTP 真實寄信。

## 本機 Postgres（Windows，測試用）

```powershell
# 安裝 PostgreSQL 後
psql -U postgres -c "CREATE DATABASE weiyuen_dev;"
# .env.local: DATABASE_URL=postgres://postgres:<密碼>@localhost:5432/weiyuen_dev
npm run db:migrate
npm run seed
npm run dev
```
