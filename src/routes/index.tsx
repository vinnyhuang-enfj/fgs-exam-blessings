import { createFileRoute } from "@tanstack/react-router";
import { Camera, Heart, Download } from "lucide-react";
import { useEffect, useState } from "react";
import { PhotoBooth } from "@/components/PhotoBooth";
import { ExternalBrowserNotice } from "@/components/ExternalBrowserNotice";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "佛光山台北道場｜2026年為考生祈福" },
      {
        name: "description",
        content: "佛光山台北道場・2026年為考生祈福。使用「與佛合影」，選擇四款祈福相框，拍下充滿祝福的紀念照。",
      },
      { property: "og:title", content: "佛光山台北道場｜2026年為考生祈福" },
      { property: "og:description", content: "心定，智慧開。用一張祈福紀念照，為努力的自己加油。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [tab, setTab] = useState<"event" | "booth">("event");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("view") === "booth") setTab("booth");
  }, []);

  return (
    <main className="min-h-screen bg-background">
      <ExternalBrowserNotice view={tab} />
      <header className="site-header">
        <a href="/" className="brand" aria-label="佛光山台北道場首頁">
          <img src="/lotus.svg" alt="" width="44" height="44" />
          <span>佛光山台北道場<small>2026年為考生祈福</small></span>
        </a>
        <span className="header-wish">心定·智慧開</span>
      </header>

      <nav className="site-nav" aria-label="主要導覽">
        {([
          ["event", "活動介紹", Heart],
          ["booth", "與佛合影", Camera],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            aria-pressed={tab === key}
            className={tab === key ? "nav-button active" : "nav-button"}
          >
            <Icon size={18} aria-hidden="true" />{label}
          </button>
        ))}
      </nav>

      {tab === "event" ? (
        <>
          <section className="event-section" aria-labelledby="event-title">
            <div className="section-heading">
              <p className="eyebrow">佛光山台北道場</p>
              <h1 id="event-title">2026年為考生祈福禮</h1>
              <button className="btn-gold event-cta" onClick={() => setTab("booth")}>
                <Camera size={20} aria-hidden="true" />開始與佛合影
              </button>
            </div>
            <img
              src="/images/佛光山台北道場-2026為考生祈福禮.png"
              alt="佛光山台北道場－2026年為考生祈福禮活動海報"
              width="941"
              height="1672"
              className="event-poster"
            />
          </section>

          <section className="keepsake-section" aria-labelledby="keepsake-title">
            <div className="section-heading">
              <p className="eyebrow">留下一張，充滿力量的紀念</p>
              <h2 id="keepsake-title">把祝福，帶在身邊。</h2>
              <p>選一款喜歡的相框，為努力的此刻留下笑容。</p>
            </div>
            <div className="blessing-steps">
              {[
                { Icon: Heart, title: "選一份祝福", text: "四款祈福相框，選擇最喜歡的祝福心意。" },
                { Icon: Camera, title: "留下你的笑容", text: "允許使用相機，拍照或錄下五秒加油影片。" },
                { Icon: Download, title: "珍藏這份力量", text: "預覽後儲存紀念照，也能分享給親友。" },
              ].map(({ Icon, title, text }) => (
                <div className="blessing-step" key={title}>
                  <span className="step-icon"><Icon size={24} aria-hidden="true" /></span>
                  <h3>{title}</h3><p>{text}</p>
                </div>
              ))}
            </div>
          </section>
          <section className="event-video-section" aria-label="活動影片">
            <iframe
              className="event-video"
              src="https://www.youtube.com/embed/8z_dv6ElMLc?playsinline=1"
              title="2026佛光山台北道場考生祈福禮影片"
              width="780"
              height="439"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </section>
        </>
      ) : (
        <section className="booth-section" aria-labelledby="booth-title">
          <div className="section-heading">
            <p className="eyebrow">2026年為考生祈福</p>
            <h1 id="booth-title">與佛合影</h1>
            <p>選一款祝福相框，與佛合影，留下祈福紀念。</p>
          </div>
          <PhotoBooth />
          <p className="booth-privacy">照片與影片在您的裝置內合成，不會上傳至伺服器。</p>
          <p className="booth-privacy">手機請使用 Safari 或 Chrome 開啟，並允許相機權限。</p>
        </section>
      )}

      <footer className="site-footer">
        <img src="/lotus.svg" alt="" width="28" height="28" />
        <p>佛光山台北道場<span>2026年為考生祈福</span></p>
        <span className="footer-wish">願你福慧增長，從容應考。</span>
      </footer>
    </main>
  );
}
