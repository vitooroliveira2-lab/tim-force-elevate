import { Link } from "@tanstack/react-router";
import { Target, Users, Repeat, TrendingUp, Percent, HeartHandshake, Star } from "lucide-react";
import { useMe, useRanking } from "@/lib/session";
import { useManagerStats } from "@/lib/queries";
import { Avatar, Card, Medal, StatCard } from "@/components/kit";
import { greeting, sinceFor } from "@/lib/constants";

export function ManagerHome() {
  const { data: me } = useMe();
  const { data: s } = useManagerStats();
  const { data: ranking } = useRanking(sinceFor("mes"));
  const teamPoints = (ranking ?? []).reduce((a, r) => a + r.points, 0);
  const store = me?.store;
  return (
    <div className="space-y-5">
      <div className="animate-rise">
        <p className="text-sm font-semibold text-muted-foreground">{store?.name}</p>
        <h1 className="font-display text-3xl font-extrabold">{greeting()}, {me?.name.split(" ")[0]} 👋</h1>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Prospecções hoje" value={s?.today ?? 0} icon={<Target className="h-4 w-4" />} />
        <StatCard label="Prospecções no mês" value={s?.month ?? 0} trend={s?.trend} icon={<TrendingUp className="h-4 w-4" />} delay={60} />
        <StatCard label="Clientes contatados" value={s?.contacted ?? 0} icon={<Users className="h-4 w-4" />} delay={120} />
        <StatCard label="Follow-ups pendentes" value={s?.fuPending ?? 0} icon={<Repeat className="h-4 w-4" />} delay={180} />
        <StatCard label="Vendas da prospecção" value={s?.salesCount ?? 0} icon={<Star className="h-4 w-4" />} delay={240} />
        <StatCard label="Conversão" value={Math.round((s?.conversion ?? 0) * 10)} format={(n) => (n / 10).toFixed(1).replace(".", ",") + "%"} icon={<Percent className="h-4 w-4" />} delay={300} />
        <StatCard label="Pós-vendas realizados" value={s?.posDone ?? 0} trend={s?.posTrend} icon={<HeartHandshake className="h-4 w-4" />} delay={360} />
        <StatCard label="Pontos da equipe" value={teamPoints} icon={<Star className="h-4 w-4" />} delay={420} />
      </section>

      <section>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Atividade dos vendedores</h2>
            <Link to="/performance" className="text-sm font-bold text-primary">Central de performance →</Link>
          </div>
          <ul className="space-y-2">
            {ranking?.map((r, i) => {
              return (
                <li key={r.seller_id}>
                  <Link to="/vendedores/$id" params={{ id: r.seller_id }} className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-3 rounded-2xl p-2.5 transition-colors hover:bg-muted">
                    <Medal pos={i + 1} />
                    <Avatar name={r.name} color={r.avatar_color} size={40} />
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-bold">{r.name}</p>
                        <span className="shrink-0 text-xs font-bold">{r.today_prospeccoes} hoje</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{r.points} pts · {r.prospeccoes} prospecções · {r.vendas} vendas</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
