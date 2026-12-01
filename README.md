# 佛光山台北道場｜2026年為考生祈福

由 [vinnyhuang-enfj/photobooth-blessed-frames](https://github.com/vinnyhuang-enfj/photobooth-blessed-frames) 改製的繁體中文活動網站，保留 React、TanStack Start、Vite 與原有拍貼功能。

程式儲存庫：[vinnyhuang-enfj/fgs-exam-blessings](https://github.com/vinnyhuang-enfj/fgs-exam-blessings)。

## 網站內容

- 考生祈福首頁與活動資訊區。
- 「與佛合影」提供四款上傳相框，依序為：金榜題名、心定自在、福慧雙修、光明前程。
- 前後鏡頭切換、拍照預覽、PNG 下載與裝置支援的原生分享。
- 五秒錄影、影片預覽及下載；麥克風授權被拒絕時仍可錄製無聲影片。
- 錄影完成後，先在裝置內製作 H.264／AAC、完整中繼資料的標準 MP4，再提供影片分享；AAC 原生編碼不可用時使用本機 WASM 編碼。分享只傳送影片附件，並保留使用者點擊授權。轉換失敗時保留可下載的原始錄影，且不會把格式／權限／交接失敗一律顯示為瀏覽器不支援。
- 照片與影片在使用者裝置內合成，不會上傳至伺服器。

完整專案位於 `C:\0-Program\fgs-exam-blessings`。活動介紹使用提供的「佛光山台北道場-2026為考生祈福禮.png」原圖，網站採用海報的天空藍、深藍、紅色及金黃色；四款相框保留提供的原始圖案。海報按原始比例顯示，不裁切內容。頁首的蓮花圖示為主題設計示意。

全站使用隨站提供的「王漢宗特圓體繁」（HanWangYenHeavy），含標題、按鈕與提示訊息。網頁字型位於 `public/fonts/HanWangYenHeavy.woff2`，原始 TTF 與授權資訊一併保存在 `public/fonts/`。四款上傳相框保留原圖文字與插畫，中央照片區透過 SVG 遮罩顯示，預覽、照片與影片使用同一合成圖層。活動海報保留提供的原圖。

## App 內建瀏覽器

偵測到 LINE、Facebook 等常見 App 內建瀏覽器時，會在進頁後自動嘗試開啟 iOS Safari 或 Android Chrome，並提供對應開啟按鈕、複製網址與選單操作提示。`view=booth` 會保留「與佛合影」頁面；Android 回退網址的 `browserFallback=1` 會停止自動重試，避免循環跳轉。剪貼簿被拒絕時會顯示可手動複製的網址。

自動切換受手機、App 與瀏覽器版本限制，不能保證免點擊。Safari 使用 `x-safari-https:` 嘗試開啟（iOS 17+，參見 [WebKit 討論](https://bugs.webkit.org/show_bug.cgi?id=240025#c9)），並非各 App 保證支援的介面；Android 使用指定 `com.android.chrome` 的 [Intent 連結](https://developer.chrome.com/docs/android/intents)，Chrome 未安裝或 App 攔截時須使用備援操作。一般 Safari／Chrome 不會觸發切換。自動化測試模擬裝置與 App 的使用者代理、驗證瀏覽器發出的導向請求與備援操作；實際離開 LINE／Facebook 並開啟手機瀏覽器仍須實機確認。

## 本機開發

需要 Node.js 22.12 以上或 Node.js 24，以及 Bun。

```powershell
bun install --frozen-lockfile
bun run dev -- --host 127.0.0.1 --port 4173
```

開啟 http://127.0.0.1:4173/ 。未安裝 Bun 時可將上述 `bun` 改為 `npx --yes bun`。

```powershell
bun run typecheck
bun run build
bunx playwright install chromium
bun run test:e2e
```

建置會預先產生首頁 HTML，靜態輸出位於 `.output/public/`。`.openai/hosting.json` 記錄 Sites 網站與靜態輸出設定。外部網域需要 HTTPS 才能使用相機；本機 localhost 與 127.0.0.1 可供測試。

## 修改活動內容

- 活動海報：`public/images/佛光山台北道場-2026為考生祈福禮.png`
- 首頁及活動資訊：`src/routes/index.tsx`
- 網站語言與共用 metadata：`src/routes/__root.tsx`
- 相框原圖：`public/frames/buddha-01.png` 至 `buddha-04.png`
- 相框合成圖層：`public/frames/buddha-01-overlay.svg` 至 `buddha-04-overlay.svg`
- 相框畫布及照片位置：`src/lib/frames.ts`
- 拍照、錄影、儲存與分享：`src/components/PhotoBooth.tsx`
- 樣式：`src/styles.css`

目前四款相框均為 1254 × 1254。照片視窗依各圖原本的中央黑色區域設定，數值記錄於 `src/lib/frames.ts`。SVG 合成圖層內嵌原始 PNG，僅以向量遮罩挖空中央連通黑色區域；佛像、人物與外框插畫保留於照片上層。更換相框時，需同步更新遮罩與照片視窗數值。

自動化測試使用模擬相機及麥克風，涵蓋四種螢幕寬度、四款相框順序、照片合成、插畫保留及 PNG 下載、鏡頭切換、分享參數、相機釋放、五秒影片錄製與下載、相機拒絕授權。真實手機相簿及系統分享選單仍需在實機確認。

影片分享測試另驗證 iOS／Android 的檔案分享呼叫、純 `video/mp4` 類型、實際 H.264／AAC 軌道、Opus／WebM 轉換、原生 AAC 不可用時的備援，以及分享取消與失敗提示。這些測試使用模擬的系統分享介面，不能證明特定版本 LINE 已接收並傳送影片；實機仍須驗收。媒體處理使用 Mediabunny 1.66.5 與 AAC 編碼擴充，來源與授權資訊位於 `public/licenses/`。

Vercel 部署使用預先產生的靜態網站 `.output/public/`；`vercel.json` 指定 Other 框架、鎖定套件安裝與建置指令、輸出目錄。Vite 設定固定 Nitro 建置目標，以維持本機與 Vercel 的靜態輸出一致。將 [Vercel 專案](https://vercel.com/vinny-huang-enfj/fgs-exam-blessings) 連到此 GitHub 儲存庫的 `main` 分支後，可隨推送自動部署。`.vercel/` 為本機部署設定與輸出，不納入 Git。

來源專案的舊海報、舊相框及其資產描述檔仍保留作為來源紀錄，目前網站不會使用。舊網站素材抓取工作流程已改為僅手動執行。
