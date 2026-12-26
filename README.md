# 中英文履歷

Next.js App Router、React、Tailwind CSS v4、shadcn/ui Base Nova、Dice UI Timeline / QR Code、Lucide、nextjs-toploader、Prettier。

## 資料來源

- `GET https://api.iistw.com/api/resume`：由後台「履歷表」管理的中英文基本資料、介紹、技能與經歷。
- `GET https://api.iistw.com/api/works?resume=true`：只顯示勾選的作品，使用後端排序。回到瀏覽器頁面時同步最新資料，頁面開啟期間每 30 秒更新；保留語言、主題與每頁筆數。網站預設每頁 10 件，可選擇 10、20、50、100 件；切換筆數回到第一頁，PDF 包含全部作品。
- 前台與 PDF 共用 API，不從舊 PDF 抽取資料。`data/resume.json` 僅供本機預覽與初始資料核對；正式內容存在後端 MongoDB。
- API 失敗顯示錯誤／重試；不以過期資料冒充最新履歷。

## 開發

```sh
npm ci
npm run dev
npm test
npm run format:check
npm run build
```

預設 port 為 6012。可用 `BACKEND_API_BASE_URL` 指定測試 API。`WORKS_PREVIEW_FILE` 僅在非 production 模式讀取本機作品快照，同時讀取本機履歷種子資料；正式環境不接受此模式。

PDF 使用 `/api/pdf?lang=tw` 或 `en`，由 Puppeteer / Chromium 列印 `/print`，等待字型與圖片載入，保留可選取文字、連結及 QR Code。Windows 預設使用已安裝的 Chrome；其他位置用 `CHROMIUM_PATH` 指定。每個程序同時僅產生一份 PDF，繁忙回傳 503 與 Retry-After；以內容雜湊快取，後台更新後自動失效。

## 部署

Server：`root@211.21.92.115`，目錄 `/home/resume.iistw.com`。使用 repo 自己的 Docker Compose；6012 僅綁定 server loopback。

首次部署先備份原靜態目錄與 `/etc/nginx/conf.d/resume.conf`，保留原站以便回復。後端先執行 `node scripts/migrate-work-display.js` 與 `node scripts/seed-resume.js`；這兩個指令只初始化缺少的資料，不覆蓋後台已儲存的內容。

```sh
git pull --ff-only
docker compose up -d --build
curl -f http://127.0.0.1:6012/
```

健康檢查通過後將 `deploy/resume.conf` 更新至 `/etc/nginx/conf.d/resume.conf`，執行 `nginx -t` 成功再 reload。新版 PDF 必須由使用者確認預覽後才正式上線。

回滾：停止 `iistw-resume`，還原備份的靜態目錄及 Nginx 設定，通過 `nginx -t` 後 reload。後端新增欄位與原有資料相容，勿刪除作品或上傳資產。

## 維護

`components/ui` 由官方 shadcn / Dice registry 安裝。網站以這些元件組合；字型以 Fontsource 自行託管。舊版中英文 PDF 保留於 `public/file/`。

Commit 必須包含 type、scope、中文 subject 與中文列點 body；scope 使用功能名稱，不使用專案名稱。

### 正式站 PDF 與限流

以 docker compose up -d --build 啟動背景生成器與網站。生成器只監聽容器內部迴圈介面，每分鐘檢查來源，每小時強制更新一次。雙語檔案都成功才替換 pdf 磁碟區的 current 版本檔，網站唯讀掛載。首次部署須等待生成器健康。生成器仍使用無沙箱 Chromium，限制來源、程序數、CPU 及記憶體，禁止對外發布其連接埠。部署 deploy/resume.conf 到 Nginx 的 http 包含目錄，測試設定後重載。API 每個來源位址每分鐘 30 次，突發 10 次，最多 6 條並行請求，超過回傳 429。

### 映像安全更新

網站使用 Node.js 24 Alpine。PDF 產生器在 Debian 建置，再將同一版 Node.js 與 standalone 程式複製到 Wolfi，執行環境只安裝列印所需的函式庫及字型。使用官方 Chrome for Testing 的 Linux x64 Headless Shell，更新時須同步核對下載網址、版本和 SHA-256。容器沿用 UID 與 GID 1000 存取 PDF 磁碟區。部署前以獨立磁碟區驗證雙語 PDF，再比對映像掃描與瀏覽器安全公告，避免漏掉非套件管理器安裝的瀏覽器。

### 原生套件更新與驗證

PDF 產生器使用 SQLite 3.55 維護分支及 ALSA 1.2.17 預發行原始碼，提交識別碼與 SHA-256 固定在 Dockerfile。僅保留空音訊裝置，不建置多裝置 PCM、拓撲解析或 SQLite FTS5。建置時以實際共享函式庫測試一般 SQL 操作與 FTS5 編譯選項。

套件由 abuild 解析 Wolfi 的共享函式庫相依性，建置期間以暫存金鑰簽署，僅在安裝該批 APK 時信任公鑰。更新時同步調整 docker/package.sh 的版本與來源日期，重跑測試、雙語 PDF 比對和完整映像掃描。只更新產生器時使用 `docker compose build --pull generator`，驗證通過後執行 `docker compose up -d --no-build --no-deps --wait generator`。
