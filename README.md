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

網站透過 Compose 的 NODE_BASE 使用 Node.js 24 Alpine，生成器使用預設的 Node.js 24 Debian 13 Slim，以接收 Debian 的 Chromium 安全更新。兩者分別在相同基底建置與執行。建置時用 apk 或 apt 更新系統套件，正式容器直接執行 Node.js，不保留 npm、Corepack 或 Yarn。定期使用 `docker compose build --pull --no-cache` 刷新安全更新，驗證候選映像後再執行 `docker compose up -d --no-build`。升級 Node.js 時同步更新 Dockerfile 和 docker-compose.yml 的版本與映像摘要。
