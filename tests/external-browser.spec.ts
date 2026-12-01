import { test, expect } from "@playwright/test";
import { detectExternalBrowser, externalBrowserUrls } from "../src/lib/external-browser";

const ios = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";
const android = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const safari = `${ios} Version/18.0 Safari/604.1`;

test("辨識常見 App 與手機系統，保留一般瀏覽器", () => {
  for (const marker of ["Line/15.0.0", "[FBAN/FBIOS;FBAV/500.0]", "Instagram 350.0", "Messenger/500.0", "MicroMessenger/8.0"]) {
    expect(detectExternalBrowser(`${ios} ${marker}`)).toBe("Safari");
    expect(detectExternalBrowser(`${android} ${marker}`)).toBe("Chrome");
  }
  expect(detectExternalBrowser(ios)).toBe("Safari");
  expect(detectExternalBrowser(`${android} ; wv`)).toBe("Chrome");
  expect(detectExternalBrowser("Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Line/15", "MacIntel", 5)).toBe("Safari");
  for (const ua of [safari, android, `${ios} CriOS/130.0.0.0`, `${ios} FxiOS/130.0`, "Mozilla/5.0 (Windows NT 10.0) Chrome/130.0.0.0 Safari/537.36"]) {
    expect(detectExternalBrowser(ua)).toBeNull();
  }
  expect(detectExternalBrowser("Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Safari/605.1.15", "MacIntel", 0)).toBeNull();
});

test("外部網址保留路徑、查詢與片段，Android 回退不會重複跳轉", () => {
  const source = "https://fgs-exam-blessings.vercel.app/a%20b?campaign=祝福%26ok&view=event&browserFallback=1#照片";
  const safariLinks = externalBrowserUrls(source, "Safari", "booth");
  const page = new URL(safariLinks.pageUrl);
  expect(page.pathname).toBe("/a%20b");
  expect(page.searchParams.get("campaign")).toBe("祝福&ok");
  expect(page.searchParams.get("view")).toBe("booth");
  expect(page.searchParams.has("browserFallback")).toBe(false);
  expect(page.hash).toBe(new URL(source).hash);
  expect(safariLinks.launchUrl).toBe(`x-safari-${page.href}`);

  const chrome = externalBrowserUrls(source, "Chrome", "booth");
  const [data, intent] = chrome.launchUrl.split("#Intent;");
  expect(data?.replace(/^intent:/, "https:")).toBe(page.href);
  expect(intent).toContain("scheme=https;package=com.android.chrome;");
  const fallback = new URL(decodeURIComponent(intent!.match(/S.browser_fallback_url=([^;]+)/)![1]!));
  expect(fallback.origin).toBe(page.origin);
  expect(fallback.searchParams.get("browserFallback")).toBe("1");
  expect(fallback.searchParams.get("view")).toBe("booth");
  expect(fallback.hash).toBe(page.hash);
});

for (const sample of [
  { name: "iPhone LINE", ua: `${ios} Line/15.0.0`, browser: "Safari" as const },
  { name: "Android Facebook", ua: `${android} [FB_IAB/FB4A;FBAV/500.0]`, browser: "Chrome" as const },
]) {
  test.describe(sample.name, () => {
    test.use({ userAgent: sample.ua });
    test("進頁自動嘗試一次，保留所在頁面、手動開啟與複製網址", async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
          writeText: async (value: string) => { document.documentElement.dataset["copiedUrl"] = value; },
        } });
      });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Page.enable");
      const requested: string[] = [];
      cdp.on("Page.frameRequestedNavigation", (event) => {
        if (/^(x-safari-|intent:)/.test(event.url)) requested.push(event.url);
      });
      await page.goto("/?view=booth", { waitUntil: "networkidle" });
      const notice = page.getByRole("complementary", { name: "外部瀏覽器開啟提示" });
      await expect(notice.getByRole("heading", { name: `請使用 ${sample.browser} 開啟本頁` })).toBeVisible();
      await expect(page.getByRole("heading", { name: "與佛合影", exact: true })).toBeVisible();
      const booth = externalBrowserUrls(page.url(), sample.browser, "booth");
      await expect.poll(() => requested).toEqual([booth.launchUrl]);

      await page.getByRole("button", { name: "活動介紹", exact: true }).click();
      const event = externalBrowserUrls(page.url(), sample.browser, "event");
      const open = notice.getByRole("link", { name: `使用 ${sample.browser} 開啟` });
      await expect(open).toHaveAttribute("href", event.launchUrl);
      expect(requested).toHaveLength(1);
      await open.click();
      await expect.poll(() => requested).toEqual([booth.launchUrl, event.launchUrl]);
      await notice.getByRole("button", { name: "複製網址", exact: true }).click();
      await expect(notice.getByRole("status")).toHaveText(`網址已複製，請貼到 ${sample.browser} 開啟。`);
      await expect(page.locator("html")).toHaveAttribute("data-copied-url", event.pageUrl);
    });
  });
}

test.describe("受限 App 的回退流程", () => {
  test.use({ userAgent: `${android} Line/15.0.0` });
  test("回退頁停止自動跳轉，剪貼簿被拒絕時顯示可複製網址", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
        writeText: async () => { throw new DOMException("Denied", "NotAllowedError"); },
      } });
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Page.enable");
    const requested: string[] = [];
    cdp.on("Page.frameRequestedNavigation", (event) => {
      if (/^(x-safari-|intent:)/.test(event.url)) requested.push(event.url);
    });
    await page.goto("/?browserFallback=1&view=booth", { waitUntil: "networkidle" });
    const notice = page.getByRole("complementary", { name: "外部瀏覽器開啟提示" });
    await expect(notice).toBeVisible();
    expect(requested).toHaveLength(0);
    await notice.getByRole("button", { name: "複製網址", exact: true }).click();
    await expect(notice.getByRole("textbox", { name: "本頁網址" })).toHaveValue(externalBrowserUrls(page.url(), "Chrome", "booth").pageUrl);
    expect(requested).toHaveLength(0);
  });
});

for (const sample of [{ name: "Safari", ua: safari }, { name: "Chrome", ua: android }]) {
  test.describe(`一般 ${sample.name}`, () => {
    test.use({ userAgent: sample.ua });
    test("直接進入合影頁，維持正常相機流程", async ({ page }) => {
      await page.goto("/?view=booth", { waitUntil: "networkidle" });
      await expect(page.getByRole("heading", { name: "與佛合影", exact: true })).toBeVisible();
      await expect(page.getByRole("complementary", { name: "外部瀏覽器開啟提示" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "拍照", exact: true })).toBeEnabled();
    });
  });
}
