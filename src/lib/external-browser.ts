export type ExternalBrowser = "Safari" | "Chrome";
export type PageView = "event" | "booth";

export function detectExternalBrowser(userAgent: string, platform = "", maxTouchPoints = 0): ExternalBrowser | null {
  const ios = /iPhone|iPad|iPod/i.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
  const android = /Android/i.test(userAgent);
  const embedded = /Line\/|FBAN\/|FBAV\/|FB_IAB\/|Instagram|Messenger|MicroMessenger|Twitter|TikTok|BytedanceWebview|Snapchat|\bwv\b/i.test(userAgent);
  const iosWebView = ios && /AppleWebKit/i.test(userAgent) && !/Safari\/|CriOS\/|FxiOS\/|EdgiOS\/|OPiOS\//i.test(userAgent);
  if (!embedded && !iosWebView) return null;
  return ios ? "Safari" : android ? "Chrome" : null;
}

export function externalBrowserUrls(href: string, browser: ExternalBrowser, view: PageView) {
  const page = new URL(href);
  page.searchParams.delete("browserFallback");
  page.searchParams.set("view", view);
  const fallback = new URL(page);
  fallback.searchParams.set("browserFallback", "1");

  // Safari's scheme is best effort (iOS 17+); the containing app can block it.
  // Android's fallback stays on this site and suppresses another automatic attempt.
  const launchUrl = browser === "Safari"
    ? `x-safari-${page.href}`
    : `${page.href.replace(/^https?:/, "intent:")}#Intent;scheme=${page.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(fallback.href)};end`;

  return { pageUrl: page.href, launchUrl };
}
