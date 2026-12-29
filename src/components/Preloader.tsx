import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const INTRO_STORAGE_KEY = 'sa_cine_intro_v2';
const INTRO_DURATION_MS = 6000;
const EXIT_DURATION_MS = 820;

interface Mote {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
  speed: number;
  hue: string;
}

export function Preloader() {
  const { platformConfig } = useAuth();
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return sessionStorage.getItem(INTRO_STORAGE_KEY) !== '1';
  });
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const exitingRef = useRef(false);

  const triggerExit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
    setExiting(true);
    window.setTimeout(() => setVisible(false), EXIT_DURATION_MS);
  }, []);

  // 6-second timeline
  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const started = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      if (exitingRef.current) return;
      const ratio = Math.min(1, (now - started) / INTRO_DURATION_MS);
      setProgress(ratio * 100);
      if (ratio < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        triggerExit();
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, triggerExit]);

  // Ambient sunlit bokeh / floating architectural dust motes
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;
    let motes: Mote[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(54, Math.max(28, Math.floor(width / 28)));
      motes = Array.from({ length: count }, (_, i) => {
        const isLarge = i % 7 === 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: isLarge ? 16 + Math.random() * 26 : 1.1 + Math.random() * 2.8,
          vy: isLarge ? -(0.1 + Math.random() * 0.16) : -(0.22 + Math.random() * 0.45),
          vx: (Math.random() - 0.5) * 0.25,
          alpha: isLarge ? 0.06 + Math.random() * 0.08 : 0.18 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          speed: 0.012 + Math.random() * 0.02,
          hue: i % 3 === 0 ? '30, 107, 184' : i % 3 === 1 ? '147, 197, 253' : '255, 255, 255',
        };
      });
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const m of motes) {
        m.x += m.vx + Math.sin(m.phase) * 0.14;
        m.y += m.vy;
        m.phase += m.speed;

        if (m.y < -60) {
          m.y = height + 40;
          m.x = Math.random() * width;
        }
        if (m.x < -60) m.x = width + 40;
        if (m.x > width + 60) m.x = -40;

        const pulse = 0.72 + Math.sin(m.phase * 1.4) * 0.28;
        const a = m.alpha * pulse;

        if (m.r > 8) {
          const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
          grad.addColorStop(0, `rgba(${m.hue}, ${a})`);
          grad.addColorStop(0.55, `rgba(${m.hue}, ${a * 0.35})`);
          grad.addColorStop(1, `rgba(${m.hue}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(${m.hue}, ${a})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [visible]);

  if (!visible) return null;

  const brandName = platformConfig.platformName || 'SA Imóveis';

  return (
    <div
      className={`fixed inset-0 z-[120] overflow-hidden flex flex-col items-center justify-center select-none sa-cine-stage ${
        exiting ? 'sa-cine-exit' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Abertura cinematográfica ${brandName}`}
    >
      {/* Atmospheric daylight backdrop gradient */}
      <div className="sa-cine-sky absolute inset-0 pointer-events-none" aria-hidden="true" />

      {/* Volumetric drifting sunbeams (light theme god rays) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="sa-cine-ray sa-cine-ray-1" />
        <div className="sa-cine-ray sa-cine-ray-2" />
        <div className="sa-cine-ray sa-cine-ray-3" />
      </div>

      {/* Subtle architectural perspective floor shimmer (no enclosing box) */}
      <div className="sa-cine-floor absolute inset-x-0 bottom-0 h-[42vh] pointer-events-none" aria-hidden="true" />

      {/* Soft ambient caustic aura strictly diffused behind the logo (NOT a circle/card shape) */}
      <div className="sa-cine-aura absolute pointer-events-none" aria-hidden="true" />

      {/* Floating dust motes & bokeh canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" aria-hidden="true" />

      {/* Horizontal anamorphic lens flare passing cleanly through the keystone */}
      <div className="sa-cine-flare pointer-events-none" aria-hidden="true" />

      {/* FREE-FLOATING LOGO SCENE — zero card, zero circle, zero square frame */}
      <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center sa-cine-camera">
        <div className="relative flex flex-col items-center">
          {/* Free SVG Architectural Monogram */}
          <svg
            viewBox="0 0 120 120"
            fill="none"
            className="w-[148px] h-[148px] sm:w-[196px] sm:h-[196px] md:w-[228px] md:h-[228px] sa-cine-mark"
            aria-hidden="true"
          >
            <defs>
              {/* Deep sapphire metallic architectural gradient */}
              <linearGradient id="saCinePrimary" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#07284E" />
                <stop offset="50%" stopColor="#0B3A6E" />
                <stop offset="100%" stopColor="#16569A" />
              </linearGradient>

              {/* Bright azure daylight gradient */}
              <linearGradient id="saCineAccent" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0E4A8C" />
                <stop offset="50%" stopColor="#1E6BB8" />
                <stop offset="100%" stopColor="#5AA6EC" />
              </linearGradient>

              {/* Traveling specular light sheen */}
              <linearGradient id="saCineSheen" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#DBEAFE" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>

              <mask id="saCineLogoMask">
                <path d="M18 96V34L60 14L102 34V96" stroke="white" strokeWidth="5.5" strokeLinecap="square" strokeLinejoin="miter" />
                <path d="M10 96H110" stroke="white" strokeWidth="4.5" strokeLinecap="square" />
                <path d="M60 32L82 88" stroke="white" strokeWidth="6.5" strokeLinecap="square" />
                <path d="M60 32L38 88" stroke="white" strokeWidth="6.5" strokeLinecap="square" />
                <path
                  d="M74 52C74 44.5 67 41 58.5 41C49 41 43 46 43 53C43 60.5 50 63.5 59.5 66C69.5 68.5 76 72 76 79.5C76 87 69 91 58.5 91C48.5 91 42 87 40 81"
                  stroke="white"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <rect x="56.5" y="18" width="7" height="7" transform="rotate(45 60 21.5)" fill="white" />
              </mask>

              <filter id="saCineKeyGlow" x="-120%" y="-120%" width="340%" height="340%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* 1. Horizon foundation line */}
            <path
              d="M10 96H110"
              stroke="url(#saCineAccent)"
              strokeWidth="4"
              strokeLinecap="square"
              className="sa-draw-horizon"
            />

            {/* 2. Architectural gabled portal frame */}
            <path
              d="M18 96V34L60 14L102 34V96"
              stroke="url(#saCinePrimary)"
              strokeWidth="5"
              strokeLinecap="square"
              strokeLinejoin="miter"
              className="sa-draw-roof"
            />

            {/* 3. Monogram "A" diagonal structural pillars */}
            <path
              d="M60 32L38 88"
              stroke="url(#saCinePrimary)"
              strokeWidth="6"
              strokeLinecap="square"
              className="sa-draw-pillar-l"
            />
            <path
              d="M60 32L82 88"
              stroke="url(#saCinePrimary)"
              strokeWidth="6"
              strokeLinecap="square"
              className="sa-draw-pillar-r"
            />

            {/* 4. Flowing sculptural "S" ribbon */}
            <path
              d="M74 52C74 44.5 67 41 58.5 41C49 41 43 46 43 53C43 60.5 50 63.5 59.5 66C69.5 68.5 76 72 76 79.5C76 87 69 91 58.5 91C48.5 91 42 87 40 81"
              stroke="url(#saCineAccent)"
              strokeWidth="5.5"
              strokeLinecap="round"
              className="sa-draw-s"
            />

            {/* 5. Diamond keystone descending with soft glow */}
            <g className="sa-cine-keystone" filter="url(#saCineKeyGlow)">
              <rect x="56.5" y="18" width="7" height="7" transform="rotate(45 60 21.5)" fill="#1E6BB8" />
            </g>

            {/* 6. Specular light beam sweeping across the exact strokes */}
            <g mask="url(#saCineLogoMask)" className="sa-cine-sweep-group">
              <rect
                x="-60"
                y="-10"
                width="48"
                height="140"
                fill="url(#saCineSheen)"
                transform="skewX(-22)"
                className="sa-cine-sweep-rect"
              />
            </g>
          </svg>

          {/* Realistic soft perspective ambient shadow grounding the free-floating logo */}
          <div className="sa-cine-shadow pointer-events-none" aria-hidden="true" />
        </div>

        {/* Free-floating wordmark with optical tracking & shimmer reveal */}
        <div className="mt-5 sm:mt-6 relative overflow-hidden">
          <h1 className="font-display font-semibold text-[#0B3A6E] text-[clamp(2.85rem,7.2vw,5.4rem)] leading-[0.95] sa-cine-wordmark">
            {brandName}
          </h1>
          <div className="sa-cine-word-sheen pointer-events-none" aria-hidden="true" />
        </div>

        {/* Expanding luminous horizon divider */}
        <div className="sa-cine-divider my-4" aria-hidden="true" />

        {/* Tagline revealing smoothly */}
        <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.34em] text-[#1E6BB8] sa-cine-sub">
          Baixo · Médio · Alto Padrão
        </p>
        <p className="mt-2.5 text-xs sm:text-[13px] text-[#64748B] tracking-[0.06em] sa-cine-tagline">
          O corretor no centro. Cada imóvel em destaque.
        </p>
      </div>

      {/* Discreet bottom edge progress line (full width, ultra-clean) */}
      <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#D6E6F5]/60 pointer-events-none" aria-hidden="true">
        <div
          className="h-full bg-gradient-to-r from-[#1E6BB8] via-[#0B3A6E] to-[#3B82F6] origin-left"
          style={{ transform: `scaleX(${progress / 100})` }}
        />
      </div>

      {/* Subtle rounded skip pill */}
      <button
        type="button"
        onClick={triggerExit}
        className="fixed bottom-6 right-6 z-20 px-4 py-2 bg-white/80 hover:bg-white backdrop-blur-md border border-[#D6E6F5] text-[11px] font-semibold tracking-[0.12em] uppercase text-[#0B3A6E] rounded-full cursor-pointer shadow-[0_8px_24px_-12px_rgba(11,58,110,0.35)] sa-cine-skip"
      >
        Pular abertura
      </button>
    </div>
  );
}
