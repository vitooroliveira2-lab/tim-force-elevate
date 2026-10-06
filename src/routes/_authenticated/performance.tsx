import { createFileRoute, Link } from "@tanstack/react-router";
import { useMe, useRanking } from "@/lib/session";
import { SellerPerformance } from "@/components/seller-performance";
import { Avatar, Card, PageHeader } from "@/components/kit";
import { sinceFor } from "@/lib/constants";
export const Route = createFileRoute("/_authenticated/performance")({
  head: () => ({ meta: [{ title: "Central de performance — TIM FORCE" }, { name: "description", content: "Atividades, pontos e resultados de cada vendedor." }, { property: "og:title", content: "Central de performance — TIM FORCE" }, { property: "og:description", content: "Acompanhe prospecções, follow-ups e vendas da equipe." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: PerformancePage,
});
function PerformancePage() {
  const { data: me } = useMe();
  const { data: ranking } = useRanking(sinceFor("mes"));
  if (!me) return null;
  if (!me.isManager && me.seller) return <div><PageHeader title="Meu desempenho" subtitle="Suas atividades e resultados" /><SellerPerformance sellerId={me.seller.id} /></div>;
  return <div><PageHeader title="Central de performance" subtitle="Atividades e resultados da equipe" /><div className="grid gap-3 sm:grid-cols-2">{ranking?.map((r) => <Link key={r.seller_id} to="/vendedores/$id" params={{ id: r.seller_id }}><Card className="flex items-center gap-3"><Avatar name={r.name} color={r.avatar_color} size={40} /><div className="min-w-0"><p className="truncate font-bold">{r.name}</p><p className="text-xs text-muted-foreground">{r.today_prospeccoes} prospecções hoje · {r.points} pts</p><p className="text-xs text-muted-foreground">{r.prospeccoes} prospecções · {r.followups} follow-ups · {r.vendas} vendas</p></div></Card></Link>)}</div></div>;
}
