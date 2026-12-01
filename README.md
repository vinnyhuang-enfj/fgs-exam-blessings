# 佛光山台北道場｜2026年為考生祈福

由 [vinnyhuang-enfj/photobooth-blessed-frames](https://github.com/vinnyhuang-enfj/photobooth-blessed-frames) 改製的繁體中文活動網站，保留 React、TanStack Start、Vite 與原有拍貼功能。

## 網站內容

- 考生祈福首頁與活動資訊區。
- 六款主題相框：金榜題名、智慧如海、心定自在、光明前程、福慧雙修、自信應考。
- 前後鏡頭切換、拍照預覽、PNG 下載與裝置支援的原生分享。
- 五秒錄影、影片預覽及下載；麥克風授權被拒絕時仍可錄製無聲影片。
- 照片與影片在使用者裝置內合成，不會上傳至伺服器。

完整專案位於 `C:\0-Program\fgs-exam-blessings`。活動介紹使用提供的「佛光山台北道場-2026為考生祈福禮.png」原圖，網站與六款相框統一採用海報的天空藍、深藍、紅色及金黃色。海報按原始比例顯示，不裁切內容。相框與蓮花圖示仍為主題設計示意。

全站使用隨站提供的「王漢宗特圓體繁」（HanWangYenHeavy），含標題、按鈕與提示訊息。網頁字型位於 `public/fonts/HanWangYenHeavy.woff2`，原始 TTF 與授權資訊一併保存在 `public/fonts/`。六款相框的文字已轉成同字型的 SVG 字形輪廓，預覽、照片與影片輸出皆不依賴使用者裝置上的字型。活動海報保留提供的原圖。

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
- 相框圖檔：`public/frames/frame01.svg` 至 `frame06.svg`
- 相框畫布及照片位置：`src/lib/frames.ts`
- 拍照、錄影、儲存與分享：`src/components/PhotoBooth.tsx`
- 樣式：`src/styles.css`

目前相框尺寸 1200 × 1200，照片視窗為 x=90、y=220、寬1020、高760。若更換正式相框，需一併更新圖片透明區域與照片視窗數值。

自動化測試使用模擬相機及麥克風，涵蓋四種螢幕寬度、六款相框照片合成及 PNG 下載、鏡頭切換、分享參數、相機釋放、五秒影片錄製與下載、相機拒絕授權。真實手機相簿及系統分享選單仍需在實機確認。

來源專案的舊海報、舊相框及其資產描述檔仍保留作為來源紀錄，目前網站不會使用。來源專案的 Vercel 與額外 GitHub 工作流程亦仍保留；如要另行在 Vercel 發布，需先依此版本的靜態輸出設定調整。
