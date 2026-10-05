import { useEffect } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { useMissionCounts, useMissions } from "@/lib/queries";
import { Bar } from "@/components/kit";
import { celebrate } from "@/lib/fx";
import { cn } from "@/lib/utils";

export function Missions({ sellerId, compact }: { sellerId?: string; compact?: boolean }) {
  const { data: missions } = useMissions();
  const { data: counts } = useMissionCounts(sellerId);
  const list = (missions ?? []).map((m) => {
    const frequency = m.frequency === "weekly" || m.frequency === "monthly" ? m.frequency : "daily";
    const done = counts?.[frequency]?.[m.type] ?? 0;
    return { ...m, done, pct: Math.min(100, (done / m.target) * 100), complete: done >= m.target };
  });
  const daily = list.filter((m) => m.frequency === "daily");
  const allDone = daily.length > 0 && daily.every((m) => m.complete);

  useEffect(() => {
    if (!allDone) return;
    const key = "missions-done-" + new Date().toDateString();
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    celebrate();
  }, [allDone]);

  return (
    <section className="space-y-5">
      <h2 className="font-display text-xl font-bold">🎯 Suas missões</h2>
      {allDone && (
        <div className="animate-pop rounded-lg bg-primary p-4 text-center text-primary-foreground">
          <p className="text-3xl">🎉</p>
          <p className="font-display text-lg font-extrabold">MISSÃO DO DIA CONCLUÍDA!</p>
        </div>
      )}
      {(["daily", "weekly", "monthly"] as const).map((frequency) => <div key={frequency} className="border-t pt-4 first:border-0 first:pt-0">
        <h3 className="mb-3 font-display text-base font-bold">{frequency === "daily" ? "Hoje" : frequency === "weekly" ? "Esta semana" : "Este mês"}</h3>
        <ul className="space-y-3">
        {(compact ? list.filter((m) => m.frequency === frequency).slice(0, 3) : list.filter((m) => m.frequency === frequency)).map((m) => (
          <li key={m.id}>
            <div className="mb-1 flex items-center gap-2">
              {m.complete ? <CheckCircle2 className="h-5 w-5 animate-pop text-success" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
              <span className={cn("flex-1 text-sm font-semibold", m.complete && "text-muted-foreground line-through")}>{m.label}</span>
              <span className="font-display text-sm font-bold">{Math.min(m.done, m.target)}/{m.target}</span>
              <span className="w-16 text-right text-xs font-bold text-primary">+{m.points} pts</span>
            </div>
            <Bar value={m.pct} tone={m.complete ? "success" : "primary"} height="h-2" />
          </li>
        ))}
        </ul>
      </div>)}
    </section>
  );
}
