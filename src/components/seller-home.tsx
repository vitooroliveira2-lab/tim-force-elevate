import { useEffect, useRef } from "react";
import { useMe, useRanking, useTotalPoints } from "@/lib/session";
import { useTodayCounts } from "@/lib/queries";
import { AnimatedNumber, Bar } from "@/components/kit";
import { Missions } from "@/components/missions";
import { SellerRegister } from "@/components/seller-register";
import { brl, sinceFor } from "@/lib/constants";
import { celebrate } from "@/lib/fx";

export function SellerHome() {
  const { data: me } = useMe();
  const sid = me?.seller?.id;
  const { data: ranking } = useRanking(sinceFor("mes"));
  const { data: total = 0 } = useTotalPoints(sid);
  const { data: counts } = useTodayCounts(sid);
  const me_r = ranking?.find((r) => r.seller_id === sid);
  const pos = ranking ? ranking.findIndex((r) => r.seller_id === sid) + 1 : 0;
  const goal = me?.seller?.monthly_goal ?? 25000;
  const done = me_r?.revenue ?? 0;
  const pct = Math.min(100, (done / goal) * 100);
  const dailyProspect = me?.seller?.daily_prospect_goal ?? 20;
  const todayP = counts?.prospeccao ?? 0;

  const fired = useRef(false);
  useEffect(() => {
    if (fired.current || pct < 100) return;
    fired.current = true;
    const k = "goal-hit-" + new Date().getMonth();
    if (!localStorage.getItem(k)) { localStorage.setItem(k, "1"); celebrate(); }
  }, [pct]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-rise">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div><p className="text-xs font-bold uppercase text-primary">TIM FORCE</p><h1 className="font-display text-2xl font-extrabold">Olá, {me?.seller?.name.split(" ")[0]} 👋</h1></div>
        <div className="text-right text-sm font-bold text-primary">⭐ <AnimatedNumber value={total} /> pts <span className="text-muted-foreground">· {pos || "–"}º no ranking</span></div>
      </header>
      <section className="space-y-2 border-y py-4">
        <div className="flex justify-between text-sm font-bold"><span>Meta do mês</span><span>{Math.round(pct)}%</span></div>
        <Bar value={pct} height="h-3" />
        <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground"><span><AnimatedNumber value={done} format={brl} /> / {brl(goal)}</span><span>{Math.max(0, dailyProspect - todayP)} prospecções faltam hoje</span></div>
      </section>
      <SellerRegister />
      <Missions sellerId={sid} />
    </div>
  );
}
