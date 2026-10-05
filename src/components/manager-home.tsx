import { Link } from "@tanstack/react-router";
import { Target, Users, Repeat, TrendingUp, Percent, HeartHandshake, Star, CalendarDays } from "lucide-react";
import { useMe, useRanking } from "@/lib/session";
import { useManagerStats } from "@/lib/queries";
import { Avatar, Bar, Card, Medal, StatCard } from "@/components/kit";
import { activityPct, brl, greeting, sinceFor, statusFor } from "@/lib/constants";

export function ManagerHome() {
  const { data: me } = useMe();
  const { data: s } = useManagerStats();
  const { data: ranking } = useRanking(sinceFor("mes"));
  const teamPoints = (ranking ?? []).reduce((a, r) => a + r.points, 0);
  const store = me?.store;
  const daily = store ? store.monthly_goal / store.working_days : 0;
  const nSellers = ranking?.length || 1;
  const teamRevenue = (ranking ?? []).reduce((a, r) => a + r.revenue, 0);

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
        <StatCard label="Vendas da prospecção" value={s?.salesFromP ?? 0} format={brl} hint={`${s?.salesCount ?? 0} vendas`} icon={<Star className="h-4 w-4" />} delay={240} />
        <StatCard label="Conversão" value={Math.round((s?.conversion ?? 0) * 10)} format={(n) => (n / 10).toFixed(1).replace(".", ",") + "%"} icon={<Percent className="h-4 w-4" />} delay={300} />
        <StatCard label="Pós-vendas realizados" value={s?.posDone ?? 0} trend={s?.posTrend} icon={<HeartHandshake className="h-4 w-4" />} delay={360} />
        <StatCard label="Pontos da equipe" value={teamPoints} icon={<Star className="h-4 w-4" />} delay={420} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="bg-hero text-primary-foreground lg:col-span-1">
          <div className="flex items-center gap-2 text-xs font-extrabold tracking-widest text-primary-foreground/70"><CalendarDays className="h-4 w-4" /> META DIÁRIA AUTOMÁTICA</div>
          <div className="mt-3 space-y-2 text-sm">
            <Row l="Meta mensal" v={brl(store?.monthly_goal ?? 0)} />
            <Row l="Dias úteis" v={String(store?.working_days ?? 0)} />
            <Row l="Meta diária da loja" v={brl(daily)} big />
            <Row l={`Meta individual (${nSellers} vendedores)`} v={`${brl(daily / nSellers)}/dia`} big />
          </div>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs font-bold"><span>Realizado (30 dias)</span><span>{Math.round((teamRevenue / (store?.monthly_goal || 1)) * 100)}%</span></div>
            <Bar value={(teamRevenue / (store?.monthly_goal || 1)) * 100} tone="light" />
            <p className="mt-1 text-xs text-primary-foreground/70">{brl(teamRevenue)} de {brl(store?.monthly_goal ?? 0)}</p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Atividade dos vendedores</h2>
            <Link to="/performance" className="text-sm font-bold text-primary">Central de performance →</Link>
          </div>
          <ul className="space-y-2">
            {ranking?.map((r, i) => {
              const goalPct = (r.revenue / r.monthly_goal) * 100;
              const st = statusFor(activityPct(r));
              return (
                <li key={r.seller_id}>
                  <Link to="/vendedores/$id" params={{ id: r.seller_id }} className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-3 rounded-2xl p-2.5 transition-colors hover:bg-muted">
                    <Medal pos={i + 1} />
                    <Avatar name={r.name} color={r.avatar_color} size={40} />
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-bold">{r.name}</p>
                        <span className="shrink-0 text-xs font-bold">{st.emoji} {st.label}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{r.points} pts · {r.prospeccoes} prospecções · {r.vendas} vendas · {Math.round(goalPct)}% da meta</p>
                      <Bar value={goalPct} className="mt-1.5" height="h-1.5" tone={goalPct >= 80 ? "success" : goalPct >= 50 ? "primary" : "red"} />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>
    </div>
  );
}

function Row({ l, v, big }: { l: string; v: string; big?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-primary-foreground/75">{l}</span>
      <span className={big ? "font-display text-lg font-extrabold" : "font-bold"}>{v}</span>
    </div>
  );
}
