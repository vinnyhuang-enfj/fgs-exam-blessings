import { test, expect, type Page } from "@playwright/test";
import { Input, BufferSource, MP4 } from "mediabunny";

async function record(page: Page) {
  await page.goto("/?view=booth", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "錄影", exact: true }).click();
  await page.getByRole("button", { name: "開始錄影", exact: true }).click();
  await expect(page.getByRole("button", { name: "分享錄影", exact: true })).toBeEnabled({ timeout: 30_000 });
}

async function inspectSharedFile(page: Page) {
  const bytes = await page.evaluate(async () => Array.from(new Uint8Array(await (window as any).sharedVideo.arrayBuffer())));
  const input = new Input({ source: new BufferSource(new Uint8Array(bytes)), formats: [MP4] });
  try {
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    expect(await video?.getCodec()).toBe("avc");
    expect(await video?.getDisplayWidth()).toBe(720);
    expect(await video?.getDisplayHeight()).toBe(720);
    expect(await audio?.getCodec()).toBe("aac");
    expect(await input.computeDuration()).toBeGreaterThan(4);
    expect(await input.computeDuration()).toBeLessThan(7);
    // Regular MP4 metadata is ready before the media data, rather than fragmented recording output.
    const data = Buffer.from(bytes);
    expect(data.indexOf(Buffer.from("moov"))).toBeLessThan(data.indexOf(Buffer.from("mdat")));
    expect(data.includes(Buffer.from("moof"))).toBe(false);
  } finally {
    input.dispose();
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).videoShares = [];
    const originalFetch = window.fetch;
    (window as any).blobFetches = 0;
    window.fetch = (...args) => {
      if (String(args[0]).startsWith("blob:")) (window as any).blobFetches++;
      return originalFetch(...args);
    };
    Object.defineProperty(navigator, "canShare", { configurable: true, value: (data: ShareData) => data.files?.every(file => file.type === "video/mp4" && file.name.endsWith(".mp4")) });
    Object.defineProperty(navigator, "share", { configurable: true, value: async (data: ShareData) => {
      (window as any).sharedVideo = data.files?.[0];
      (window as any).videoShares.push({ keys: Object.keys(data), type: data.files?.[0]?.type, active: navigator.userActivation.isActive, blobFetches: (window as any).blobFetches });
      if ((window as any).videoShareFailure) throw new DOMException("Simulated native share failure", (window as any).videoShareFailure);
    } });
  });
});

for (const device of [
  { name: "iOS Safari", ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1" },
  { name: "Android Chrome", ua: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36" },
]) {
  test.describe(device.name, () => {
    test.use({ userAgent: device.ua, viewport: { width: 390, height: 844 } });
    test("分享純 MP4 附件，保留使用者點擊授權及 AAC 聲音", async ({ page }) => {
      await record(page);
      await page.getByRole("button", { name: "分享錄影", exact: true }).click();
      await expect.poll(() => page.evaluate(() => (window as any).videoShares.length)).toBe(1);
      expect(await page.evaluate(() => (window as any).videoShares[0])).toEqual({ keys: ["files"], type: "video/mp4", active: true, blobFetches: 0 });
      await inspectSharedFile(page);
      if (device.name === "iOS Safari") {
        await page.getByRole("button", { name: "儲存錄影", exact: true }).click();
        await expect.poll(() => page.evaluate(() => (window as any).videoShares.length)).toBe(2);
        expect(await page.evaluate(() => (window as any).videoShares[1].active)).toBe(true);
        expect(await page.evaluate(() => (window as any).blobFetches)).toBe(0);
      }
    });
  });
}

test("原生 AAC 不可用時，在本機將 Opus 轉為 AAC，聲音不遺失", async ({ page }) => {
  await page.addInitScript(() => {
    const supports = MediaRecorder.isTypeSupported.bind(MediaRecorder);
    MediaRecorder.isTypeSupported = type => !type.includes("mp4a.40.2") && supports(type);
    const config = AudioEncoder.isConfigSupported.bind(AudioEncoder);
    AudioEncoder.isConfigSupported = async options => options.codec.startsWith("mp4a") ? { supported: false, config: options } : config(options);
  });
  await record(page);
  await page.getByRole("button", { name: "分享錄影", exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).videoShares.length)).toBe(1);
  await inspectSharedFile(page);
});

test("只能錄 WebM 的裝置會先轉成 H.264/AAC MP4 再分享", async ({ page }) => {
  await page.addInitScript(() => {
    const supports = MediaRecorder.isTypeSupported.bind(MediaRecorder);
    MediaRecorder.isTypeSupported = type => !type.includes("mp4") && supports(type);
  });
  await record(page);
  await page.getByRole("button", { name: "分享錄影", exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).videoShares.length)).toBe(1);
  await inspectSharedFile(page);
});

test("分享失敗顯示對應原因，取消不誤報，影片仍能儲存", async ({ page }) => {
  await record(page);
  for (const [name, message] of [
    ["DataError", "影片未能交給分享 App"],
    ["NotAllowedError", "系統未允許這次影片分享"],
    ["InvalidStateError", "另一個分享視窗尚未結束"],
    ["TypeError", "系統未接受這次影片附件"],
  ]) {
    await page.evaluate(value => { (window as any).videoShareFailure = value; }, name);
    await page.getByRole("button", { name: "分享錄影", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText(message!);
    await expect(page.getByRole("button", { name: "分享錄影", exact: true })).toBeEnabled();
  }
  await page.evaluate(() => { (window as any).videoShareFailure = "AbortError"; });
  await page.getByRole("button", { name: "分享錄影", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.evaluate(() => { Object.defineProperty(navigator, "canShare", { configurable: true, value: () => false }); });
  await page.getByRole("button", { name: "分享錄影", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("此裝置目前無法直接分享影片附件");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "儲存錄影", exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/\.mp4$/);
});

test("無法轉換時保留原始錄影，不提供會遺失影像的分享檔案", async ({ page }) => {
  await page.addInitScript(() => {
    const supports = MediaRecorder.isTypeSupported.bind(MediaRecorder);
    MediaRecorder.isTypeSupported = type => !type.includes("mp4") && supports(type);
    const config = VideoEncoder.isConfigSupported.bind(VideoEncoder);
    VideoEncoder.isConfigSupported = async options => options.codec.startsWith("avc") ? { supported: false, config: options } : config(options);
  });
  await page.goto("/?view=booth", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "錄影", exact: true }).click();
  await page.getByRole("button", { name: "開始錄影", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("無法完成 MP4 影片製作", { timeout: 30_000 });
  await expect(page.getByRole("button", { name: "分享錄影", exact: true })).toBeDisabled();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "儲存錄影", exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/\.webm$/);
});
