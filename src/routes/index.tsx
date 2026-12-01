import { createFileRoute } from "@tanstack/react-router";
import { Camera, Heart, Download, Sparkles } from "lucide-react";
import { useState } from "react";
import { PhotoBooth } from "@/components/PhotoBooth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "佛光山台北道場｜2026年為考生祈福" },
      {
        name: "description",
        content: "佛光山台北道場・2026年為考生祈福。選一款祈福相框，拍下充滿祝福的紀念照，帶著安定與自信迎接每一場考試。",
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

  return (
    <main className="min-h-screen bg-background">
      <header className="site-header">
        <a href="/" className="brand" aria-label="佛光山台北道場首頁">
          <img src="/lotus.svg" alt="" width="44" height="44" />
          <span>佛光山台北道場<small>2026年為考生祈福</small></span>
        </a>
        <span className="header-wish">心定・智慧開</span>
      </header>

      <nav className="site-nav" aria-label="主要導覽">
        {([
          ["event", "活動介紹", Heart],
          ["booth", "祈福拍貼機", Camera],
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
          <section className="blessing-hero" aria-labelledby="event-title">
            <div className="hero-copy">
              <p className="eyebrow"><span />2026年為考生祈福</p>
              <h1 id="event-title">每一分努力，<br />都有<span>祝福相伴。</span></h1>
              <p className="hero-description">願你心有所定，學有所成。<br />讓佛光山台北道場的祝福，陪伴你從容應考，<br className="hidden sm:block" />走向屬於自己的光明前程。</p>
              <button className="btn-gold hero-cta" onClick={() => setTab("booth")}>
                <Camera size={20} aria-hidden="true" />拍下我的祈福照
              </button>
              <p className="hero-note">為自己加油，也把祝福送給身邊的考生。</p>
            </div>
            <div className="hero-art">
              <img src="/blessing-illustration.svg" alt="書本上綻放的蓮花，象徵學習與智慧的祝福" width="600" height="600" />
              <div className="art-caption"><Sparkles size={18} aria-hidden="true" /><span>心定，智慧開。<small>願每一位考生，自信前行。</small></span></div>
            </div>
          </section>

          <section className="keepsake-section" aria-labelledby="keepsake-title">
            <div className="section-heading">
              <p className="eyebrow">留下一張，充滿力量的紀念</p>
              <h2 id="keepsake-title">把祝福，帶在身邊。</h2>
              <p>選一款喜歡的相框，為努力的此刻留下笑容。</p>
            </div>
            <div className="blessing-steps">
              {[
                { Icon: Heart, title: "選一份祝福", text: "六款祈福相框，選擇最喜歡的祝福心意。" },
                { Icon: Camera, title: "留下你的笑容", text: "允許使用相機，拍照或錄下五秒加油影片。" },
                { Icon: Download, title: "珍藏這份力量", text: "預覽後儲存紀念照，也能分享給親友。" },
              ].map(({ Icon, title, text }) => (
                <div className="blessing-step" key={title}>
                  <span className="step-icon"><Icon size={24} aria-hidden="true" /></span>
                  <h3>{title}</h3><p>{text}</p>
                </div>
              ))}
            </div>
            <div className="activity-notice">
              <p><strong>活動資訊</strong>　活動日期、流程與報名方式待道場公告後補充。</p>
              <p>本頁插畫與相框為主題設計示意，正式活動視覺待確認。</p>
            </div>
          </section>
        </>
      ) : (
        <section className="booth-section" aria-labelledby="booth-title">
          <div className="section-heading">
            <p className="eyebrow">2026年為考生祈福</p>
            <h1 id="booth-title">我的祈福紀念照</h1>
            <p>選一款祝福相框，帶著微笑與自信出發。</p>
          </div>
          <PhotoBooth />
          <p className="booth-privacy">照片與影片在您的裝置內合成，不會上傳至伺服器。</p>
          <p className="booth-privacy">相框為主題設計示意。手機請使用 Safari 或 Chrome 開啟，並允許相機權限。</p>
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
