export type Rect = { x: number; y: number; w: number; h: number };

export type Frame = {
  id: string;
  label: string;
  url: string;
  overlay: string;
  /** natural size of the frame artwork */
  canvas: { w: number; h: number };
  /** photo window measured on the artwork */
  window: Rect;
};

export const FRAMES: Frame[] = [
  {
    id: "frame01",
    label: "金榜題名",
    url: "/frames/frame01.svg",
    overlay: "/frames/frame01.svg",
    canvas: { w: 1200, h: 1200 },
    window: { x: 90, y: 220, w: 1020, h: 760 },
  },
  {
    id: "frame02",
    label: "智慧如海",
    url: "/frames/frame02.svg",
    overlay: "/frames/frame02.svg",
    canvas: { w: 1200, h: 1200 },
    window: { x: 90, y: 220, w: 1020, h: 760 },
  },
  {
    id: "frame03",
    label: "心定自在",
    url: "/frames/frame03.svg",
    overlay: "/frames/frame03.svg",
    canvas: { w: 1200, h: 1200 },
    window: { x: 90, y: 220, w: 1020, h: 760 },
  },
  {
    id: "frame04",
    label: "光明前程",
    url: "/frames/frame04.svg",
    overlay: "/frames/frame04.svg",
    canvas: { w: 1200, h: 1200 },
    window: { x: 90, y: 220, w: 1020, h: 760 },
  },
  {
    id: "frame05",
    label: "福慧雙修",
    url: "/frames/frame05.svg",
    overlay: "/frames/frame05.svg",
    canvas: { w: 1200, h: 1200 },
    window: { x: 90, y: 220, w: 1020, h: 760 },
  },
  {
    id: "frame06",
    label: "自信應考",
    url: "/frames/frame06.svg",
    overlay: "/frames/frame06.svg",
    canvas: { w: 1200, h: 1200 },
    window: { x: 90, y: 220, w: 1020, h: 760 },
  },
];


export function windowPct(frame: Frame) {
  return {
    left: (frame.window.x / frame.canvas.w) * 100,
    top: (frame.window.y / frame.canvas.h) * 100,
    width: (frame.window.w / frame.canvas.w) * 100,
    height: (frame.window.h / frame.canvas.h) * 100,
  };
}

export type Adjust = { zoom: number; offsetX: number; offsetY: number };

export const DEFAULT_ADJUST: Adjust = { zoom: 1, offsetX: 0, offsetY: 0 };

/** cover-fit so the photo always fills the window, plus zoom/offset fine tuning */
export function computeFit(win: Rect, sw: number, sh: number, adjust: Adjust) {
  const base = Math.max(win.w / sw, win.h / sh);
  const scale = base * adjust.zoom;
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = win.x + (win.w - dw) / 2 + adjust.offsetX * win.w;
  const dy = win.y + (win.h - dh) / 2 + adjust.offsetY * win.h;
  return { dx, dy, dw, dh };
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** synchronous single-frame composite used by both photo and video paths */
export function drawComposite(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  sw: number,
  sh: number,
  frame: Frame,
  adjust: Adjust,
  overlay: HTMLImageElement,
  mirror = false,
) {
  const win: Rect = { ...frame.window };
  ctx.clearRect(0, 0, frame.canvas.w, frame.canvas.h);
  ctx.fillStyle = "#000";
  ctx.fillRect(win.x, win.y, win.w, win.h);

  const { dx, dy, dw, dh } = computeFit(win, sw, sh, adjust);
  ctx.save();
  ctx.beginPath();
  ctx.rect(win.x, win.y, win.w, win.h);
  ctx.clip();
  if (mirror) {
    ctx.translate(frame.canvas.w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, frame.canvas.w - dx - dw, dy, dw, dh);
  } else {
    ctx.drawImage(source, dx, dy, dw, dh);
  }
  ctx.restore();
  ctx.drawImage(overlay, 0, 0, frame.canvas.w, frame.canvas.h);
}

export async function composite(
  source: CanvasImageSource & { width?: number; height?: number },
  sw: number,
  sh: number,
  frame: Frame,
  adjust: Adjust,
  mirror = false,
): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = frame.canvas.w;
  canvas.height = frame.canvas.h;
  const ctx = canvas.getContext("2d")!;
  // keep the photo strictly inside the window so the frame border stays visible
  const win: Rect = { ...frame.window };
  ctx.fillStyle = "#000";
  ctx.fillRect(win.x, win.y, win.w, win.h);

  const { dx, dy, dw, dh } = computeFit(win, sw, sh, adjust);
  ctx.save();
  ctx.beginPath();
  ctx.rect(win.x, win.y, win.w, win.h);
  ctx.clip();
  if (mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, canvas.width - dx - dw, dy, dw, dh);
  } else {
    ctx.drawImage(source, dx, dy, dw, dh);
  }
  ctx.restore();

  const art = await loadImage(frame.overlay);
  ctx.drawImage(art, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}
