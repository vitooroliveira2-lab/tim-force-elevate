import { useEffect } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { useMissions, useTodayCounts } from "@/lib/queries";
import { Bar, Card } from "@/components/kit";
import { celebrate } from "@/lib/fx";
import { cn } from "@/lib/utils";

export function Missions({ sellerId, compact }: { sellerId?: string; compact?: boolean }) {
  const { data: missions } = useMissions();
  const { data: counts } = useTodayCounts(sellerId);
  const list = (missions ?? []).map((m) => {
    const done = counts?.[m.type] ?? 0;
    return { ...m, done, pct: Math.min(100, (done / m.target) * 100), complete: done >= m.target };
  });
  const allDone = list.length > 0 && list.every((m) => m.complete);
  const earned = list.filter((m) => m.complete).reduce((a, m) => a + m.points, 0);

  useEffect(() => {
    if (!allDone) return;
    const key = "missions-done-" + new Date().toDateString();
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    celebrate();
  }, [allDone]);

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">🎯 Missões de hoje</h2>
        <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-extrabold text-foreground">+{earned} pts</span>
      </div>
      {allDone && (
        <div className="mb-3 animate-pop rounded-2xl bg-hero p-4 text-center text-primary-foreground">
          <p className="text-3xl">🎉</p>
          <p className="font-display text-lg font-extrabold">MISSÃO DO DIA CONCLUÍDA!</p>
        </div>
      )}
      <ul className="space-y-3">
        {(compact ? list.slice(0, 3) : list).map((m) => (
          <li key={m.id}>
            <div className="mb-1 flex items-center gap-2">
              {m.complete ? <CheckCircle2 className="h-5 w-5 animate-pop text-success" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
              <span className={cn("flex-1 text-sm font-semibold", m.complete && "text-muted-foreground line-through")}>{m.label}</span>
              <span className="font-display text-sm font-bold">{Math.min(m.done, m.target)}/{m.target}</span>
              <span className="w-12 text-right text-xs font-bold text-muted-foreground">+{m.points}</span>
            </div>
            <Bar value={m.pct} tone={m.complete ? "success" : "primary"} height="h-2" />
          </li>
        ))}
      </ul>
    </Card>
  );
}
