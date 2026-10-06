import confetti from "canvas-confetti";
import { createRoot } from "react-dom/client";

export function celebrate() {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#0033A0", "#E4002B", "#ffffff", "#00A3E0", "#FFC72C"];
  confetti({ particleCount: 120, spread: 80, origin: { y: 0.65 }, colors });
  setTimeout(() => confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0 }, colors }), 200);
  setTimeout(() => confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1 }, colors }), 350);
}

/** Floating "+10 PONTOS 🚀" that rises and fades. */
export function floatPoints(text: string) {
  if (typeof document === "undefined") return;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  root.render(
    <div className="pointer-events-none fixed left-1/2 top-1/2 z-[100] max-w-[90vw] animate-float-up rounded-lg bg-hero px-6 py-3 text-center font-display text-xl font-extrabold text-primary-foreground shadow-glow">
      {text}
    </div>,
  );
  setTimeout(() => {
    root.unmount();
    host.remove();
  }, 1700);
}

/** Distinct confirmed referral-sale celebration. */
export function celebrateReferral(bonus: number) {
  celebrate();
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  root.render(<div role="status" className="pointer-events-none fixed inset-0 z-[110] grid place-items-center px-5"><div className="animate-pop max-w-sm rounded-lg border-2 border-gold bg-card p-8 text-center text-foreground shadow-glow"><div className="mb-3 text-5xl">🤝🏆</div><p className="font-display text-2xl font-extrabold">VENDA POR INDICAÇÃO!</p><p className="mt-3 font-display text-xl font-bold text-primary">+{bonus} PONTOS DE BÔNUS</p></div></div>);
  setTimeout(() => { root.unmount(); host.remove(); }, 3200);
}
