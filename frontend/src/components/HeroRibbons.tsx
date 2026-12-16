// Ambient colour field behind the homepage hero: a few broad, soft ribbons that drift slowly.
// Drawn small on a canvas and scaled up with a CSS blur (cheap on phones). Pauses off-screen;
// with reduced motion it draws one still frame.
import { useEffect, useRef } from "react";

const RIBBONS = [
  { from: "#f6c453", to: "#ff8a5c", y: 0.30, amp: 0.10, speed: 0.00018, width: 0.30, phase: 0 },
  { from: "#ff8a5c", to: "#f05a7e", y: 0.52, amp: 0.12, speed: 0.00014, width: 0.24, phase: 1.7 },
  { from: "#3d6bff", to: "#8fb0ff", y: 0.72, amp: 0.09, speed: 0.00011, width: 0.20, phase: 3.1 },
  { from: "#ffd98a", to: "#f6c453", y: 0.16, amp: 0.07, speed: 0.00022, width: 0.16, phase: 4.4 },
];

export default function HeroRibbons({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const W = 320, H = 220; // drawn small, scaled up by CSS
    canvas.width = W; canvas.height = H;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      for (const r of RIBBONS) {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, r.from); g.addColorStop(1, r.to);
        ctx.fillStyle = g;
        ctx.beginPath();
        const top = (x: number) => H * (r.y + r.amp * Math.sin(x / W * Math.PI * 2 + t * r.speed * 6 + r.phase));
        const band = H * r.width;
        ctx.moveTo(-10, top(-10));
        for (let x = 0; x <= W + 10; x += 8) ctx.lineTo(x, top(x));
        for (let x = W + 10; x >= -10; x -= 8) ctx.lineTo(x, top(x) + band * (0.7 + 0.3 * Math.cos(x / W * Math.PI + t * r.speed * 4)));
        ctx.closePath();
        ctx.globalAlpha = 0.9;
        ctx.fill();
      }
    };

    if (reduce) { draw(0); return; }
    let raf = 0, visible = true, last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || t - last < 33) return; // ~30fps is plenty for a slow drift
      last = t;
      draw(t);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none blur-2xl ${className}`} />;
}
