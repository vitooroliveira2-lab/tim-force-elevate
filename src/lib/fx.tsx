import confetti from "canvas-confetti";
import { createRoot } from "react-dom/client";

export function celebrate() {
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
    <div className="pointer-events-none fixed left-1/2 top-1/2 z-[100] animate-float-up whitespace-nowrap rounded-full bg-hero px-6 py-3 font-display text-2xl font-extrabold text-primary-foreground shadow-glow">
      {text}
    </div>,
  );
  setTimeout(() => {
    root.unmount();
    host.remove();
  }, 1700);
}
