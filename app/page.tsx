"use client";

/**
 * app/page.tsx  — WpDev Keyboard · Premium Scrollytelling Landing Page
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Architecture at a glance
 * ─────────────────────────
 *  ┌─ <ScrollContainer>  height: 500vh  ──────────────────────────────────┐
 *  │   ┌─ <StickyStage>  position: sticky; height: 100vh  ──────────────┐ │
 *  │   │   <canvas>            ← frame animation (HTML5 Canvas)         │ │
 *  │   │   <TextOverlays>      ← Framer Motion text at scroll positions  │ │
 *  │   └────────────────────────────────────────────────────────────────┘ │
 *  └──────────────────────────────────────────────────────────────────────┘
 *
 * Scroll progress (0 → 1) is derived from:
 *    scrollY / (scrollHeight - windowHeight)
 * and mapped to a frame index [0, TOTAL_FRAMES - 1].
 *
 * Frame images are expected at:   /frames/frame_001.webp … frame_120.webp
 * Replace with your actual product render sequence.
 *
 * ── Dependencies (install before running) ───────────────────────────────────
 *   npm install lenis framer-motion
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

// ─── Constants ────────────────────────────────────────────────────────────────

/** Total number of frames in the animation sequence */
const TOTAL_FRAMES = 96;

/**
 * Build the URL for a given frame index (1-based, zero-padded to 3 digits).
 * Swap this function out to point at your actual render sequence.
 *
 * Example real path: /frames/frame_001.webp, /frames/frame_002.webp …
 *
 * For demo purposes we fall back to a generated placeholder if the real
 * frames are not present — the canvas will display a synthetic keyboard.
 */
function getFrameUrl(index: number): string {
  const padded = String(index).padStart(3, "0");
  return `/frames/frame_${padded}.webp`;
}

// ─── Storytelling copy — edit to match your actual product moments ────────────

interface TextScene {
  /** Scroll progress [0, 1] at which this scene becomes active */
  from: number;
  /** Scroll progress at which this scene fades out */
  to: number;
  text: string;
  /** Tailwind-compatible position classes for coarse layout */
  position: "left" | "center" | "right";
  /** Optional sub-line */
  sub?: string;
}

const SCENES: TextScene[] = [
  {
    from: 0,
    to: 0.18,
    text: "WpDev Keyboard",
    sub: "A new standard in mechanical input",
    position: "center",
  },
  {
    from: 0.22,
    to: 0.42,
    text: "Built for Precision",
    sub: "0.1 mm actuation tolerance",
    position: "left",
  },
  {
    from: 0.55,
    to: 0.75,
    text: "Layered Engineering",
    sub: "Six-layer acoustic dampening",
    position: "right",
  },
  {
    from: 0.85,
    to: 1.0,
    text: "Assembled. Ready.",
    sub: "Ships in 72 hours",
    position: "center",
  },
];

// ─── Helper: draw a synthetic keyboard frame onto the canvas ─────────────────
/**
 * Fallback renderer used when real frame images are unavailable.
 * Draws a stylised top-down keyboard that subtly rotates as progress advances.
 * Delete this function once you have real product frames.
 */
function drawSyntheticFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number
) {
  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;

  // Perspective tilt driven by scroll progress
  const tilt = progress * Math.PI * 0.3; // 0 → ~54° rotation feeling
  const scale = 0.55 + progress * 0.12; // slight zoom-in
  const kbW = Math.min(w * 0.72, 560);
  const kbH = kbW * 0.38;

  ctx.save();
  ctx.translate(cx, cy);

  // Simple 2-D skew to simulate isometric rotation
  const skewY = Math.sin(tilt) * 0.22;
  ctx.transform(1, skewY, 0, 1 - Math.abs(skewY) * 0.3, 0, 0);
  ctx.scale(scale, scale);

  // ── Body ──────────────────────────────────────────────────────────────────
  const rx = kbW / 2;
  const ry = kbH / 2;
  const cornerR = 18;

  const bodyGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
  bodyGrad.addColorStop(0, "#2a2a2a");
  bodyGrad.addColorStop(0.5, "#1a1a1a");
  bodyGrad.addColorStop(1, "#111");

  ctx.beginPath();
  ctx.moveTo(-rx + cornerR, -ry);
  ctx.lineTo(rx - cornerR, -ry);
  ctx.quadraticCurveTo(rx, -ry, rx, -ry + cornerR);
  ctx.lineTo(rx, ry - cornerR);
  ctx.quadraticCurveTo(rx, ry, rx - cornerR, ry);
  ctx.lineTo(-rx + cornerR, ry);
  ctx.quadraticCurveTo(-rx, ry, -rx, ry - cornerR);
  ctx.lineTo(-rx, -ry + cornerR);
  ctx.quadraticCurveTo(-rx, -ry, -rx + cornerR, -ry);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Subtle rim highlight
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // ── Keys ──────────────────────────────────────────────────────────────────
  const rows = 4;
  const cols = 14;
  const gap = 4;
  const keyW = (kbW - 32 - gap * (cols - 1)) / cols;
  const keyH = (kbH - 32 - gap * (rows - 1)) / rows;
  const startX = -rx + 16;
  const startY = -ry + 16;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const kx = startX + c * (keyW + gap);
      const ky = startY + r * (keyH + gap);
      const kr = 4;

      // Keys light up progressively as progress advances
      const keyIndex = r * cols + c;
      const totalKeys = rows * cols;
      const lit = keyIndex / totalKeys < progress * 1.4;

      const keyGrad = ctx.createLinearGradient(kx, ky, kx + keyW, ky + keyH);
      if (lit) {
        keyGrad.addColorStop(0, `rgba(180,160,255,${0.6 + progress * 0.4})`);
        keyGrad.addColorStop(1, `rgba(100,80,200,${0.5 + progress * 0.3})`);
      } else {
        keyGrad.addColorStop(0, "rgba(70,70,70,0.9)");
        keyGrad.addColorStop(1, "rgba(45,45,45,0.9)");
      }

      ctx.beginPath();
      ctx.moveTo(kx + kr, ky);
      ctx.lineTo(kx + keyW - kr, ky);
      ctx.quadraticCurveTo(kx + keyW, ky, kx + keyW, ky + kr);
      ctx.lineTo(kx + keyW, ky + keyH - kr);
      ctx.quadraticCurveTo(kx + keyW, ky + keyH, kx + keyW - kr, ky + keyH);
      ctx.lineTo(kx + kr, ky + keyH);
      ctx.quadraticCurveTo(kx, ky + keyH, kx, ky + keyH - kr);
      ctx.lineTo(kx, ky + kr);
      ctx.quadraticCurveTo(kx, ky, kx + kr, ky);
      ctx.closePath();
      ctx.fillStyle = keyGrad;
      ctx.fill();

      if (lit) {
        // Glow bloom
        ctx.shadowColor = "rgba(160,120,255,0.6)";
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
  }

  // ── Cable ─────────────────────────────────────────────────────────────────
  const cableOpacity = Math.max(0, 1 - progress * 3);
  if (cableOpacity > 0) {
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.bezierCurveTo(0, ry + 60, 40, ry + 80, 40, ry + 140);
    ctx.strokeStyle = `rgba(80,80,80,${cableOpacity})`;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  ctx.restore();
}

// ─── Preloader Component ──────────────────────────────────────────────────────

function Preloader({ progress }: { progress: number }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#ECECEC]"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
    >
      {/* Brand mark */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="mb-12 font-[family-name:var(--font-display)] text-xs tracking-[0.35em] text-neutral-400 uppercase"
      >
        WpDev
      </motion.div>

      {/* Progress bar */}
      <div className="w-40 h-px bg-neutral-300 overflow-hidden">
        <motion.div
          className="h-full bg-neutral-800"
          style={{ width: `${progress * 100}%` }}
          transition={{ duration: 0.1 }}
        />
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="mt-5 text-[11px] tracking-[0.2em] text-neutral-400 uppercase"
      >
        Loading experience…
      </motion.p>
    </motion.div>
  );
}

// ─── Text Overlay Component ───────────────────────────────────────────────────

function SceneText({ scene }: { scene: TextScene }) {
  const alignClass =
    scene.position === "left"
      ? "items-start text-left pl-8 md:pl-16 lg:pl-24"
      : scene.position === "right"
        ? "items-end text-right pr-8 md:pr-16 lg:pr-24"
        : "items-center text-center px-6";

  return (
    <motion.div
      key={scene.text}
      className={`absolute inset-0 flex flex-col justify-center pointer-events-none ${alignClass}`}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Main headline */}
      <h2
        className="
          text-neutral-900
          font-[family-name:var(--font-display)]
          font-bold
          text-4xl sm:text-5xl md:text-6xl lg:text-7xl
          leading-[1.05]
          tracking-tight
          max-w-[14ch]
        "
        style={{
          textShadow: "0 1px 40px rgba(236,236,236,0.9)",
        }}
      >
        {scene.text}
      </h2>

      {/* Sub-line */}
      {scene.sub && (
        <motion.p
          className="
            mt-3
            text-neutral-500
            text-sm sm:text-base md:text-lg
            tracking-[0.04em]
            font-light
            max-w-[28ch]
          "
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          {scene.sub}
        </motion.p>
      )}
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Page() {
  // ── Refs ────────────────────────────────────────────────────────────────
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  /**
   * We store images in a plain ref array — NOT in state — so updating it
   * never causes a re-render.  Drawing is done imperatively via RAF.
   */
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const currentFrameRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);
  const needsDrawRef = useRef(false); // dirty flag: only draw when frame changes

  // ── State ────────────────────────────────────────────────────────────────
  const [loadedCount, setLoadedCount] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [activeScene, setActiveScene] = useState<TextScene | null>(SCENES[0]);

  // ─── Canvas drawing helper ─────────────────────────────────────────────
  /**
   * Draws the current frame onto the canvas.
   * Uses `object-fit: contain` semantics — the image is letterboxed/pillarboxed
   * so the product always stays centred without cropping.
   */
  const drawFrame = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width: W, height: H } = canvas;
    ctx.clearRect(0, 0, W, H);

    const img = imagesRef.current[frameIndex];

    if (img?.complete && img.naturalWidth > 0) {
      // ── Contain-fit scaling ─────────────────────────────────────────────
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const canvasAspect = W / H;
      let drawW: number, drawH: number, dx: number, dy: number;

      if (imgAspect > canvasAspect) {
        // Image is wider → fit width, letterbox top & bottom
        drawW = W;
        drawH = W / imgAspect;
        dx = 0;
        dy = (H - drawH) / 2;
      } else {
        // Image is taller → fit height, pillarbox left & right
        drawH = H;
        drawW = H * imgAspect;
        dx = (W - drawW) / 2;
        dy = 0;
      }

      ctx.drawImage(img, dx, dy, drawW, drawH);
    } else {
      // ── Synthetic fallback (remove once real frames are ready) ───────────
      const progress = frameIndex / (TOTAL_FRAMES - 1);
      drawSyntheticFrame(ctx, W, H, progress);
    }
  }, []);

  // ─── RAF draw loop ─────────────────────────────────────────────────────
  /**
   * Runs continuously while the page is visible.
   * Only calls drawFrame() when the dirty flag is set, keeping GPU usage low.
   */
  const startRafLoop = useCallback(() => {
    function loop() {
      if (needsDrawRef.current) {
        drawFrame(currentFrameRef.current);
        needsDrawRef.current = false;
      }
      rafIdRef.current = requestAnimationFrame(loop);
    }
    rafIdRef.current = requestAnimationFrame(loop);
  }, [drawFrame]);

  // ─── Preload image sequence ─────────────────────────────────────────────
  useEffect(() => {
    let loaded = 0;
    const images: HTMLImageElement[] = new Array(TOTAL_FRAMES);

    for (let i = 0; i < TOTAL_FRAMES; i++) {
      const img = new Image();
      img.src = getFrameUrl(i + 1); // frames are 1-indexed

      img.onload = () => {
        loaded++;
        setLoadedCount(loaded);
        // All frames loaded — hide the preloader
        if (loaded === TOTAL_FRAMES) {
          setIsReady(true);
        }
      };

      img.onerror = () => {
        /**
         * If frames don't exist (e.g. during development without real assets),
         * we still count them as "loaded" so the experience starts.
         * The drawFrame function will fall back to the synthetic renderer.
         */
        loaded++;
        setLoadedCount(loaded);
        if (loaded === TOTAL_FRAMES) {
          setIsReady(true);
        }
      };

      images[i] = img;
    }

    imagesRef.current = images;
  }, []);

  // ─── Canvas resize handling ─────────────────────────────────────────────
  /**
   * Keeps canvas pixel dimensions in sync with its CSS size.
   * devicePixelRatio ensures crisp rendering on HiDPI / Retina screens.
   */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    function resize() {
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.scale(dpr, dpr);
      // Redraw after resize
      needsDrawRef.current = true;
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  // ─── Start RAF loop once ready ──────────────────────────────────────────
  useEffect(() => {
    if (!isReady) return;

    // Trigger the very first frame immediately
    needsDrawRef.current = true;
    startRafLoop();

    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, [isReady, startRafLoop]);

  // ─── Scroll listener ────────────────────────────────────────────────────
  /**
   * Maps window.scrollY → frame index and active text scene.
   * Uses a passive listener so it never blocks the main thread.
   */
  useEffect(() => {
    if (!isReady) return;

    function onScroll() {
      const scrollY = window.scrollY;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;

      // Clamp progress to [0, 1]
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));

      // Map progress to frame index
      const frameIndex = Math.min(
        TOTAL_FRAMES - 1,
        Math.floor(progress * (TOTAL_FRAMES - 1))
      );

      if (frameIndex !== currentFrameRef.current) {
        currentFrameRef.current = frameIndex;
        needsDrawRef.current = true; // signal RAF loop to redraw
      }

      // Determine which text scene is active
      const scene =
        SCENES.find((s) => progress >= s.from && progress <= s.to) ?? null;
      setActiveScene(scene);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    // Run once immediately to handle page load at scroll > 0
    onScroll();

    return () => window.removeEventListener("scroll", onScroll);
  }, [isReady]);

  // ─── Render ─────────────────────────────────────────────────────────────
  return (
    <>
      {/*
       * ── Global page background ─────────────────────────────────────────
       * The fog-gray sits behind everything.  All other sections inherit it.
       */}
      <main className="bg-[#ECECEC] min-h-screen font-sans">

        {/* ── Preloader ───────────────────────────────────────────────────── */}
        <AnimatePresence>
          {!isReady && (
            <Preloader progress={loadedCount / TOTAL_FRAMES} />
          )}
        </AnimatePresence>

        {/*
         * ── Scroll container ────────────────────────────────────────────────
         * Height controls how much scroll distance the animation plays over.
         * 500vh ≈ 5× the viewport — feel free to increase for more breathing room.
         */}
        <div
          ref={containerRef}
          style={{ height: "500vh" }}
          className="relative"
        >
          {/*
           * ── Sticky stage ────────────────────────────────────────────────────
           * position: sticky keeps this fixed to the viewport while the parent
           * container is still scrollable.  This is the entire "scene" area.
           */}
          <div className="sticky top-0 h-screen w-full overflow-hidden">

            {/* ── HTML5 Canvas ───────────────────────────────────────────── */}
            {/*
             * The canvas is sized to 100% of the stage.
             * drawFrame() handles contain-fit scaling internally so the product
             * is never cropped on any screen size.
             */}
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full"
              aria-label="WpDev Keyboard product animation"
            />

            {/* ── Subtle radial vignette ─────────────────────────────────── */}
            {/*
             * A soft gradient from transparent centre → fog edge.
             * This grounds the floating product without adding a hard shadow.
             */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "radial-gradient(ellipse 80% 80% at 50% 50%, transparent 40%, rgba(236,236,236,0.55) 100%)",
              }}
            />

            {/* ── Text overlays ─────────────────────────────────────────── */}
            <AnimatePresence mode="wait">
              {activeScene && <SceneText key={activeScene.text} scene={activeScene} />}
            </AnimatePresence>

            {/* ── Scroll cue (visible at start only) ────────────────────── */}
            <motion.div
              className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: isReady ? 1 : 0 }}
              transition={{ delay: 1.2, duration: 0.8 }}
            >
              <span className="text-[10px] tracking-[0.3em] text-neutral-400 uppercase">
                Scroll
              </span>
              {/* Animated chevron */}
              <motion.div
                className="w-px h-6 bg-neutral-400 origin-top"
                animate={{ scaleY: [1, 0.3, 1] }}
                transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
              />
            </motion.div>

            {/* ── Nav bar ────────────────────────────────────────────────── */}
            <header className="absolute top-0 left-0 right-0 flex items-center justify-between px-8 md:px-12 py-6 pointer-events-none">
              <span className="text-[11px] tracking-[0.35em] text-neutral-500 uppercase font-medium">
                WpDev
              </span>
              <nav className="hidden md:flex gap-8">
                {["Specs", "Gallery", "Order"].map((item) => (
                  <button
                    key={item}
                    className="text-[11px] tracking-[0.2em] text-neutral-400 hover:text-neutral-700 uppercase transition-colors duration-200 pointer-events-auto"
                  >
                    {item}
                  </button>
                ))}
              </nav>
            </header>
          </div>
        </div>

        {/*
         * ── Below-fold sections ──────────────────────────────────────────────
         * These appear once the user has scrolled past the main animation.
         * Add your CTA, specs, gallery, etc. here.
         */}
        <section className="min-h-screen flex flex-col items-center justify-center px-6 bg-[#ECECEC]">
          {/* Divider */}
          <div className="w-16 h-px bg-neutral-400 mb-16" />

          {/* Specs grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-4xl w-full mb-20">
            {[
              { label: "Actuation", value: "45g", desc: "Linear feel" },
              { label: "Dampening", value: "6-layer", desc: "Acoustic foam stack" },
              { label: "Polling rate", value: "8000 Hz", desc: "Ultra-low latency" },
            ].map((spec) => (
              <div key={spec.label} className="text-center">
                <p className="text-[10px] tracking-[0.35em] text-neutral-400 uppercase mb-2">
                  {spec.label}
                </p>
                <p className="text-4xl font-bold text-neutral-900 tracking-tight mb-1">
                  {spec.value}
                </p>
                <p className="text-sm text-neutral-500">{spec.desc}</p>
              </div>
            ))}
          </div>

          {/* CTA */}
          <button className="
            group flex items-center gap-3
            bg-neutral-900 text-white
            px-8 py-4 rounded-full
            text-[11px] tracking-[0.25em] uppercase
            hover:bg-neutral-700
            transition-colors duration-300
          ">
            Reserve yours
            <span className="group-hover:translate-x-1 transition-transform duration-200">→</span>
          </button>

          <p className="mt-6 text-[11px] tracking-[0.15em] text-neutral-400">
            Limited first batch · Est. delivery Q3 2025
          </p>
        </section>

      </main>
    </>
  );
}
