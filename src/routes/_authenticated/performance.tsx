import { createFileRoute, Link } from "@tanstack/react-router";
import { useMe, useRanking } from "@/lib/session";
import { SellerPerformance } from "@/components/seller-performance";
import { Avatar, Bar, Card, PageHeader } from "@/components/kit";
import { activityPct, sinceFor, statusFor } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/performance")({
  head: () => ({ meta: [{ title: "Central de performance — TIM FORCE" }, { name: "description", content: "Atividade mínima, gaps e status de cada vendedor." }] }),
  component: PerformancePage,
});

function PerformancePage() {
  const { data: me } = useMe();
  if (!me) return null;
  if (!me.isManager && me.seller) return (<div><PageHeader title="Meu desempenho" subtitle="Quantas prospecções preciso fazer hoje?" /><SellerPerformance sellerId={me.seller.id} /></div>);
  return <Central />;
}

function Central() {
  const { data: me } = useMe();
  const { data: ranking } = useRanking(sinceFor("mes"));
  const rows = (ranking ?? []).map((r) => ({ ...r, act: activityPct(r), st: statusFor(activityPct(r)), gap: r.daily_prospect_goal - r.today_prospeccoes }));
  const groups = [
    { key: "Excelente", title: "🟢 Dentro da atividade esperada" },
    { key: "Atenção", title: "🟡 Próximos da meta" },
    { key: "Baixa atividade", title: "🔴 Abaixo da atividade esperada" },
  ];
  const storeMin = (me?.store?.min_daily_prospects ?? 8) * rows.length;
  const storeToday = rows.reduce((a, r) => a + r.today_prospeccoes, 0);
  const storeGap = storeMin - storeToday;

  return (
    <div>
      <PageHeader title="Central de performance" subtitle="Quem precisa de atenção agora" />
      <Card className="mb-5 bg-hero text-primary-foreground">
        <p className="text-xs font-extrabold tracking-widest text-primary-foreground/70">ATIVIDADE MÍNIMA DIÁRIA · LOJA</p>
        <div className="mt-3 grid grid-cols-3 text-center">
          <div><p className="font-display text-3xl font-extrabold">{storeMin}</p><p className="text-xs text-primary-foreground/70">Meta</p></div>
          <div><p className="font-display text-3xl font-extrabold">{storeToday}</p><p className="text-xs text-primary-foreground/70">Realizado</p></div>
          <div><p className="font-display text-3xl font-extrabold">{storeGap > 0 ? `-${storeGap}` : "✓"}</p><p className="text-xs text-primary-foreground/70">Gap</p></div>
        </div>
        <Bar value={(storeToday / Math.max(1, storeMin)) * 100} tone="light" className="mt-3" />
        <p className="mt-2 text-sm font-semibold">{storeGap > 0 ? `Faltam ${storeGap} prospecções para a loja atingir a atividade mínima.` : "Loja acima da atividade mínima hoje!"}</p>
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        {groups.map((g) => {
          const list = rows.filter((r) => r.st.label === g.key);
          return (
            <div key={g.key}>
              <h2 className="mb-2 font-display font-bold">{g.title} <span className="text-muted-foreground">({list.length})</span></h2>
              <div className="space-y-2">
                {list.length === 0 && <p className="rounded-2xl border border-dashed p-4 text-center text-xs text-muted-foreground">Ninguém aqui</p>}
                {list.map((r) => {
                  const idle = r.last_activity ? Math.floor((Date.now() - new Date(r.last_activity).getTime()) / 864e5) : 99;
                  return (
                    <Link key={r.seller_id} to="/vendedores/$id" params={{ id: r.seller_id }}>
                      <Card className="p-3 transition-transform hover:-translate-y-0.5">
                        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                          <Avatar name={r.name} color={r.avatar_color} size={38} />
                          <div className="min-w-0">
                            <p className="truncate font-bold">{r.name}</p>
                            <p className="text-xs text-muted-foreground">Hoje: {r.today_prospeccoes}/{r.daily_prospect_goal} · média {Math.round(r.act)}%</p>
                          </div>
                          <span className={`font-display text-lg font-extrabold ${r.gap > 0 ? "text-destructive" : "text-success"}`}>{r.gap > 0 ? `-${r.gap}` : "✓"}</span>
                        </div>
                        <Bar value={r.act} className="mt-2" height="h-1.5" tone={r.st.label === "Excelente" ? "success" : r.st.label === "Atenção" ? "warning" : "red"} />
                        {r.gap > 0 && <p className="mt-1.5 text-[11px] font-semibold text-muted-foreground">Faltam {r.gap} prospecções para a atividade mínima.</p>}
                        {idle >= 2 && <p className="mt-1 text-[11px] font-bold text-destructive">⚠ Há {idle} dias sem registrar prospecções</p>}
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
