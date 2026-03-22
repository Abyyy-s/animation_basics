"use client";

import { useEffect, useRef, useState } from "react";
import { useScroll, useTransform, motion, AnimatePresence } from "framer-motion";
import SmoothScroll from "@/components/SmoothScroll";

// Total frames for the scrollytelling animation
const TOTAL_FRAMES = 120; // 60-120 frames requested

// Function to safely generate a fallback frame for demonstration, ensuring "runs without errors"
// It generates a stylized image of a keyboard shifting perspective
const generateMockFrame = (index: number): string => {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#ECECEC";
  ctx.fillRect(0, 0, 1920, 1080);

  ctx.save();
  ctx.translate(1920 / 2, 1080 / 2);

  const progress = index / TOTAL_FRAMES;
  const scale = 1.6 - progress * 0.6; 
  ctx.scale(scale, scale);

  ctx.transform(1, 0, 0, 0.8 + Math.sin(progress * Math.PI) * 0.2, 0, progress * 100);

  // Draw Keyboard Base
  ctx.fillStyle = "#FFFFFF";
  ctx.shadowColor = "rgba(0,0,0,0.15)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 30;
  ctx.beginPath();
  ctx.roundRect(-450, -180, 900, 360, 32);
  ctx.fill();

  // Draw Keyboard Cavity
  ctx.fillStyle = "#F5F5F7";
  ctx.shadowColor = "transparent";
  ctx.beginPath();
  ctx.roundRect(-420, -150, 840, 300, 20);
  ctx.fill();

  // Draw Keys Mockup
  ctx.fillStyle = "#E5E5EA";
  for(let row = 0; row < 5; row++) {
    for(let col = 0; col < 15; col++) {
      ctx.beginPath();
      ctx.roundRect(-400 + col * 55, -130 + row * 58, 48, 48, 8);
      ctx.fill();
    }
  }

  // Draw branding/text
  ctx.fillStyle = "#1D1D1F";
  ctx.font = '600 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.globalAlpha = 0.5;
  ctx.fillText("WpDev • Frame " + index, 0, 0);

  ctx.restore();
  return canvas.toDataURL("image/jpeg", 0.6);
};

export default function ScrollytellingPage() {
  const [loaded, setLoaded] = useState(false);
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { scrollYProgress } = useScroll();
  
  // Transform scroll progress (0-1) to frame index
  const frameIndex = useTransform(scrollYProgress, [0, 1], [0, TOTAL_FRAMES - 1]);

  // Storytelling Overlays mappings (opacity + translate)
  const op1 = useTransform(scrollYProgress, [0, 0.1, 0.15], [1, 1, 0]);
  const y1 = useTransform(scrollYProgress, [0, 0.15], [0, -60]);

  const op2 = useTransform(scrollYProgress, [0.15, 0.25, 0.35], [0, 1, 0]);
  const y2 = useTransform(scrollYProgress, [0.15, 0.25], [60, 0]);

  const op3 = useTransform(scrollYProgress, [0.45, 0.60, 0.70], [0, 1, 0]);
  const y3 = useTransform(scrollYProgress, [0.45, 0.60], [60, 0]);

  const op4 = useTransform(scrollYProgress, [0.80, 0.90, 1], [0, 1, 1]); 
  const y4 = useTransform(scrollYProgress, [0.80, 0.90], [60, 0]);

  // 1. Loading Preloader: Preload all frames
  useEffect(() => {
    let loadedCount = 0;
    const imgArray: HTMLImageElement[] = [];

    // Preload sequence
    for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const img = new Image();
        const src = `/assets/keyboard/frame_${i.toString().padStart(4, "0")}.webp`;
        img.src = src;

        let hasLoaded = false;
        const handleLoad = () => {
          if (hasLoaded) return;
          hasLoaded = true;
          imgArray[i - 1] = img; 
          loadedCount++;
          if (loadedCount === TOTAL_FRAMES) {
             setImages(imgArray);
             setLoaded(true);
          }
        };

        img.onload = handleLoad;
        img.onerror = () => {
          img.onerror = null;
          img.src = generateMockFrame(i);
        };
    }
  }, []);

  // 2. Render Loop with requestAnimationFrame
  useEffect(() => {
    if (!loaded || !canvasRef.current || images.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { alpha: false }); 
    if (!ctx) return;

    let animationFrameId: number;
    let lastRenderedIndex = -1;

    // Handle high DPI displays
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    const resizeCanvas = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      lastRenderedIndex = -1; // force redraw
    };
    
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const render = () => {
      const MathRound = Math.round(frameIndex.get());
      const currentIndex = Math.min(
        TOTAL_FRAMES - 1,
        Math.max(0, MathRound)
      );

      // PERFORMANCE OPTIMIZATION: Avoid unnecessary re-renders
      if (currentIndex !== lastRenderedIndex) {
        const img = images[currentIndex];
        
        if (img) {
          const canvasRatio = canvas.width / canvas.height;
          const imgRatio = img.width / img.height;
          
          let drawWidth = canvas.width;
          let drawHeight = canvas.height;
          let offsetX = 0;
          let offsetY = 0;

          if (canvasRatio > imgRatio) {
            drawHeight = canvas.height;
            drawWidth = img.width * (canvas.height / img.height);
            offsetX = (canvas.width - drawWidth) / 2;
          } else {
            drawWidth = canvas.width;
            drawHeight = img.height * (canvas.width / img.width);
            offsetY = (canvas.height - drawHeight) / 2;
          }

          ctx.fillStyle = "#ECECEC";
          ctx.fillRect(0, 0, canvas.width, canvas.height); 
          ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
          
          lastRenderedIndex = currentIndex;
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [loaded, images, frameIndex]);

  return (
    <SmoothScroll>
      <div className="bg-[#ECECEC] text-[#1D1D1F] min-h-screen font-sans selection:bg-[#1D1D1F] selection:text-white">
        <AnimatePresence>
          {!loaded && (
            <motion.div
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#ECECEC]"
            >
              <motion.div 
                animate={{ rotate: 360 }} 
                transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                className="w-12 h-12 rounded-full border-[3px] border-[#1D1D1F]/10 border-t-[#1D1D1F] mb-6 shadow-sm"
              />
              <p className="text-[#1D1D1F] text-sm font-semibold tracking-[0.2em] uppercase">
                Loading experience...
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="relative h-[400vh]">
          <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center">
            
            <canvas 
              ref={canvasRef} 
              className="absolute inset-0 w-full h-full" 
              style={{
                 transform: "translateZ(0)",
                 willChange: "transform"
              }}
            />

            <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-center max-w-7xl mx-auto px-6 w-full h-full">
              
              <motion.div 
                style={{ opacity: op1, y: y1 }} 
                className="absolute inset-x-8 md:inset-x-0 top-1/2 -translate-y-1/2 text-center"
              >
                <h1 className="text-6xl md:text-8xl lg:text-[7rem] font-bold tracking-tighter text-[#1D1D1F]">
                  WpDev Keyboard
                </h1>
              </motion.div>

              <motion.div 
                style={{ opacity: op2, y: y2 }} 
                className="absolute left-8 md:left-24 top-1/2 -translate-y-1/2 text-left"
              >
                <h2 className="text-5xl md:text-7xl lg:text-8xl font-semibold tracking-tighter text-[#1D1D1F] leading-[1.1]">
                  Built for <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-500 to-gray-800">Precision</span>
                </h2>
              </motion.div>

              <motion.div 
                style={{ opacity: op3, y: y3 }} 
                className="absolute right-8 md:right-24 top-1/2 -translate-y-1/2 text-right"
              >
                <h2 className="text-5xl md:text-7xl lg:text-8xl font-semibold tracking-tighter text-[#1D1D1F] leading-[1.1]">
                  Layered <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-l from-gray-500 to-gray-800">Engineering</span>
                </h2>
              </motion.div>

              <motion.div 
                style={{ opacity: op4, y: y4 }} 
                className="absolute inset-x-8 md:inset-x-0 top-1/2 -translate-y-1/2 text-center"
              >
                <h2 className="text-6xl md:text-8xl lg:text-[7rem] font-bold tracking-tighter text-[#1D1D1F]">
                  Assembled. <br className="md:hidden" /><span className="opacity-60">Ready.</span>
                </h2>
              </motion.div>

            </div>
          </div>
        </main>
      </div>
    </SmoothScroll>
  );
}
