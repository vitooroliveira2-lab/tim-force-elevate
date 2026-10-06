import { useMe, useRanking, useTotalPoints } from "@/lib/session";
import { useTodayCounts } from "@/lib/queries";
import { AnimatedNumber } from "@/components/kit";
import { Missions } from "@/components/missions";
import { SellerRegister } from "@/components/seller-register";
import { sinceFor } from "@/lib/constants";

export function SellerHome() {
  const { data: me } = useMe();
  const sid = me?.seller?.id;
  const { data: ranking } = useRanking(sinceFor("mes"));
  const { data: total = 0 } = useTotalPoints(sid);
  const { data: counts } = useTodayCounts(sid);
  const pos = ranking ? ranking.findIndex((r) => r.seller_id === sid) + 1 : 0;
  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-rise">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div><p className="text-xs font-bold uppercase text-primary">TIM FORCE</p><h1 className="font-display text-2xl font-extrabold">Olá, {me?.seller?.name.split(" ")[0]} 👋</h1></div>
        <div className="text-right text-sm font-bold text-primary">⭐ <AnimatedNumber value={total} /> pts <span className="text-muted-foreground">· {pos || "–"}º no ranking</span></div>
      </header>
      <p className="text-sm font-semibold text-muted-foreground">{counts?.prospeccao ?? 0} prospecções hoje · {counts?.follow_up ?? 0} follow-ups</p>
      <SellerRegister />
      <Missions sellerId={sid} />
    </div>
  );
}
