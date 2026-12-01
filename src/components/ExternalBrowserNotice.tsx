import { useEffect, useRef, useState } from "react";
import { detectExternalBrowser, externalBrowserUrls, type ExternalBrowser, type PageView } from "@/lib/external-browser";

export function ExternalBrowserNotice({ view }: { view: PageView }) {
  const [device, setDevice] = useState<{ browser: ExternalBrowser; href: string } | null>(null);
  const [copyStatus, setCopyStatus] = useState<"copied" | "manual" | null>(null);
  const attempted = useRef(false);

  useEffect(() => {
    const browser = detectExternalBrowser(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
    if (browser) setDevice({ browser, href: window.location.href });
  }, []);

  const links = device ? externalBrowserUrls(device.href, device.browser, view) : null;
  useEffect(() => {
    if (!device || !links || attempted.current) return;
    attempted.current = true;
    if (new URL(device.href).searchParams.get("browserFallback") === "1") return;
    try {
      window.location.assign(links.launchUrl);
    } catch {
      // Keep the manual link and copy option available when the app blocks navigation.
    }
  }, [device, links?.launchUrl]);

  if (!device || !links) return null;

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(links.pageUrl);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("manual");
    }
  };

  return (
    <aside aria-label="外部瀏覽器開啟提示" className="mx-4 my-4 space-y-3 rounded-xl border border-border bg-secondary p-4 text-foreground lg:mx-auto lg:max-w-3xl">
      <h2 className="text-base font-bold">請使用 {device.browser} 開啟本頁</h2>
      <p className="text-sm">App 內建瀏覽器可能限制相機與下載功能。若未自動切換，請點下方按鈕開啟 {device.browser}。</p>
      <div className="flex flex-wrap gap-2">
        <a href={links.launchUrl} className="btn-gold inline-flex items-center justify-center">使用 {device.browser} 開啟</a>
        <button onClick={copyUrl} className="btn-outline">複製網址</button>
      </div>
      <p className="text-sm">若未切換，請點上方按鈕；仍無反應時，點 App 的「⋯」或分享選單，選擇在外部瀏覽器開啟，或將網址貼到 {device.browser}。</p>
      {copyStatus === "copied" && <p role="status" className="text-sm">網址已複製，請貼到 {device.browser} 開啟。</p>}
      {copyStatus === "manual" && (
        <label className="block text-sm">
          請長按下方網址複製，再貼到 {device.browser} 開啟。
          <input aria-label="本頁網址" readOnly value={links.pageUrl} onFocus={(event) => event.currentTarget.select()} className="mt-2 w-full rounded border border-border bg-card p-2 text-base" />
        </label>
      )}
    </aside>
  );
}
