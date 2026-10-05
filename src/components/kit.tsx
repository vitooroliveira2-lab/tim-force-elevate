import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { levelFor } from "@/lib/constants";

export function AnimatedNumber({ value, format, duration = 1100 }: { value: number; format?: (n: number) => string; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(a + (value - a) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  const n = Math.round(display);
  return <>{format ? format(n) : n.toLocaleString("pt-BR")}</>;
}

export function Bar({ value, className, tone = "primary", height = "h-2.5" }: { value: number; className?: string; tone?: "primary" | "gold" | "success" | "warning" | "red" | "light"; height?: string }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(Math.max(0, Math.min(100, value))), 80);
    return () => clearTimeout(t);
  }, [value]);
  const tones = {
    primary: "bg-gradient-to-r from-primary to-primary-glow",
    gold: "bg-gold",
    success: "bg-success",
    warning: "bg-warning",
    red: "bg-tim-red",
    light: "bg-primary-foreground",
  };
  return (
    <div className={cn("relative w-full overflow-hidden rounded-full bg-muted", tone === "light" && "bg-primary-foreground/20", height, className)}>
      <div className={cn("relative h-full overflow-hidden rounded-full transition-[width] duration-1000 ease-out", tones[tone])} style={{ width: `${w}%` }}>
        <span className="absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-gradient-to-r from-transparent via-primary-foreground/40 to-transparent" />
      </div>
    </div>
  );
}

export function Card({ className, children, style }: { className?: string; children: ReactNode; style?: React.CSSProperties }) {
  return <div style={style} className={cn("rounded-2xl border bg-card p-4 shadow-card animate-rise", className)}>{children}</div>;
}

export function StatCard({ label, value, format, hint, icon, delay = 0, trend }: { label: string; value: number; format?: (n: number) => string; hint?: string; icon?: ReactNode; delay?: number; trend?: number }) {
  return (
    <Card className="relative overflow-hidden" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
        {icon && <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">{icon}</div>}
      </div>
      <p className="mt-2 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
        <AnimatedNumber value={value} format={format} />
      </p>
      {trend !== undefined && (
        <p className={cn("mt-1 text-xs font-semibold", trend >= 0 ? "text-success" : "text-destructive")}>
          {trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}% vs. período anterior
        </p>
      )}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}

export function Avatar({ name, color, size = 40, className }: { name: string; color?: string; size?: number; className?: string }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div
      className={cn("grid shrink-0 place-items-center rounded-full font-display font-bold text-primary-foreground ring-2 ring-card", className)}
      style={{ width: size, height: size, background: color ?? "var(--primary)", fontSize: size * 0.38 }}
    >
      {initials}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
      <div className="min-w-0">
        <h1 className="truncate font-display text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function LevelBadge({ points, light }: { points: number; light?: boolean }) {
  const { level } = levelFor(points);
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider", light ? "bg-primary-foreground/15 text-primary-foreground" : "bg-accent text-accent-foreground")}>
      {level.emoji} {level.name}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">{children}</div>;
}

export function Medal({ pos }: { pos: number }) {
  if (pos === 1) return <span className="text-2xl">🏆</span>;
  if (pos === 2) return <span className="text-2xl">🥈</span>;
  if (pos === 3) return <span className="text-2xl">🥉</span>;
  return <span className="grid h-7 w-7 place-items-center rounded-full bg-muted font-display text-sm font-bold text-muted-foreground">{pos}º</span>;
}
