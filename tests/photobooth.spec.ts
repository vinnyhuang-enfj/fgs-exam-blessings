import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const labels = ["金榜題名", "心定自在", "福慧雙修", "光明前程"];

test("首頁主題、行動入口與四種螢幕寬度", async ({ page }, testInfo) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page).toHaveTitle("佛光山台北道場｜2026年為考生祈福");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
  const poster = page.getByAltText("佛光山台北道場－2026年為考生祈福禮活動海報");
  await expect(poster).toBeVisible();
  const posterUrl = await poster.getAttribute("src");
  expect(posterUrl).toBe("/images/佛光山台北道場-2026為考生祈福禮.png");
  const posterResponse = await page.request.get(posterUrl!);
  expect(await posterResponse.body()).toEqual(await readFile(new URL("../public/images/佛光山台北道場-2026為考生祈福禮.png", import.meta.url)));
  await expect(page.getByText("活動日期、流程與報名方式待道場公告後補充。", { exact: false })).toHaveCount(0);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const posterSize = await poster.evaluate((img: HTMLImageElement) => ({
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      displayedRatio: img.getBoundingClientRect().width / img.getBoundingClientRect().height,
    }));
    expect(posterSize.naturalWidth).toBe(941);
    expect(posterSize.naturalHeight).toBe(1672);
    expect(posterSize.displayedRatio).toBeCloseTo(941 / 1672, 2);
    await page.screenshot({ path: testInfo.outputPath(`home-${width}.png`), fullPage: true });
  }
  await page.getByRole("button", { name: "開始與佛合影" }).click();
  await expect(page.getByRole("heading", { name: "與佛合影" })).toBeVisible();
  await expect(page.getByRole("button", { name: "拍照", exact: true })).toBeEnabled();
});

test("四款相框都能拍照、合成並下載包含影像的 PNG", async ({ page }, testInfo) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "與佛合影", exact: true }).click();
  await expect(page.getByRole("group", { name: "圖框樣式" }).getByRole("button")).toHaveText(labels);
  for (const [index, label] of labels.entries()) {
    await expect(page.getByRole("button", { name: label, exact: true }).getByRole("img")).toHaveAttribute("src", `/frames/buddha-0${index + 1}.png`);
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page.getByRole("button", { name: label, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "拍照", exact: true })).toBeEnabled();
    await expect.poll(() => page.locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth)).toBeGreaterThan(0);
    await page.getByRole("button", { name: "拍照", exact: true }).click();
    const preview = page.getByAltText("合成預覽");
    await expect(preview).toBeVisible();
    await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1254);
    const pixels = await preview.evaluate(async (img: HTMLImageElement, frameIndex: number) => {
      const c = document.createElement("canvas");
      c.width = c.height = 1254;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const points = [[250, 400], [900, 1000], [40, 40], [450, 1150]];
      const artwork = points.map(([x, y]) => [...ctx.getImageData(x!, y!, 1, 1).data]);
      const original = new Image();
      original.src = `/frames/buddha-0${frameIndex + 1}.png`;
      await original.decode();
      const border = [...ctx.getImageData(10, 10, 1, 1).data];
      const photo = [...ctx.getImageData(600, 600, 1, 1).data];
      ctx.drawImage(original, 0, 0);
      return {
        border,
        photo,
        artwork,
        originalArtwork: points.map(([x, y]) => [...ctx.getImageData(x!, y!, 1, 1).data]),
      };
    }, index);
    expect(pixels.border[3]).toBe(255);
    expect(pixels.photo[3]).toBe(255);
    expect(pixels.photo.slice(0, 3).some((value) => value > 10)).toBe(true);
    expect(pixels.artwork).toEqual(pixels.originalArtwork);
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "儲存照片", exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^FGS-Taipei-Exam-2026-\d+\.png$/);
    const path = testInfo.outputPath(`frame-${index + 1}.png`);
    await download.saveAs(path);
    const png = await readFile(path);
    expect(png.readUInt32BE(16)).toBe(1254);
    expect(png.readUInt32BE(20)).toBe(1254);
    await page.getByRole("button", { name: "重新拍照", exact: true }).click();
  }
});

test("手機拍照、翻轉鏡頭、分享文字及返回時釋放相機", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "與佛合影", exact: true }).click();
  await expect(page.getByRole("button", { name: "拍照", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "翻轉鏡頭", exact: true }).click();
  await expect(page.getByRole("button", { name: "拍照", exact: true })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("booth-mobile.png"), fullPage: true });
  await expect.poll(() => page.locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "拍照", exact: true }).click();
  await expect(page.getByAltText("合成預覽")).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => {
        document.body.dataset["sharedTitle"] = data.title;
        document.body.dataset["sharedFile"] = data.files?.[0]?.name;
      },
    });
  });
  await page.getByRole("button", { name: "分享照片", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-shared-title", "佛光山台北道場｜2026年為考生祈福");
  await expect(page.locator("body")).toHaveAttribute("data-shared-file", /^FGS-Taipei-Exam-2026-/);
  await page.getByRole("button", { name: "重新拍照", exact: true }).click();
  await expect(page.getByRole("button", { name: "拍照", exact: true })).toBeEnabled();
  await page.locator("video").evaluate((video: HTMLVideoElement) => {
    const track = (video.srcObject as MediaStream).getVideoTracks()[0]!;
    Object.defineProperty(window, "testCameraTrack", { value: track });
  });
  await page.getByRole("button", { name: "活動介紹", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { testCameraTrack: MediaStreamTrack }).testCameraTrack.readyState)).toBe("ended");
});

test("祈福影片錄製、預覽與下載", async ({ page }, testInfo) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "與佛合影", exact: true }).click();
  await expect(page.getByRole("button", { name: "錄影", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "錄影", exact: true }).click();
  await page.getByRole("button", { name: "開始錄影", exact: true }).click();
  await expect(page.getByRole("button", { name: "結束錄影", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "儲存錄影", exact: true })).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => page.locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth)).toBe(720);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "儲存錄影", exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^FGS-Taipei-Exam-2026-\d+\.(mp4|webm)$/);
  const path = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(path);
  expect((await readFile(path)).length).toBeGreaterThan(1000);
  await page.getByRole("button", { name: "重新錄影", exact: true }).click();
  await expect(page.getByRole("button", { name: "拍照", exact: true })).toBeEnabled();
});

test("相機權限被拒絕時提供說明與重試", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("Denied", "NotAllowedError"); };
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "與佛合影", exact: true }).click();
  await expect(page.getByRole("button", { name: "重新嘗試", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "拍照", exact: true })).toBeDisabled();
  await expect(page.getByText("瀏覽器目前封鎖了本網站的相機權限，需要重新授權才能使用「與佛合影」。")).toBeVisible();
});
