import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, Empty, PageHeader } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { usePendingAfterSales, usePendingFollowUps } from "@/lib/queries";
import { useMe, useRanking } from "@/lib/session";
import { fmtDate, sinceFor } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/alertas")({
  head: () => ({ meta: [{ title: "Alertas — TIM FORCE" }, { name: "description", content: "Central de notificações da equipe." }, { property: "og:title", content: "Alertas — TIM FORCE" }, { property: "og:description", content: "Central de notificações da equipe." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AlertasPage,
});

const ICONS: Record<string, string> = { bell: "🔔", alert: "⚠️", trophy: "🏆", target: "🎯", heart: "💙", flame: "🔥" };

function AlertasPage() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data: notes } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100)).data ?? [],
  });
  const { data: fus } = usePendingFollowUps();
  const { data: afters } = usePendingAfterSales();
  const { data: ranking } = useRanking(sinceFor("mes"));
  const eod = new Date(); eod.setHours(23, 59, 59);
  const live: string[] = [];
  const fuToday = (fus ?? []).filter((f) => new Date(f.due_at) <= eod).length;
  if (fuToday) live.push(`🔔 ${me?.isManager ? "A equipe tem" : "Você tem"} ${fuToday} follow-ups para hoje.`);
  const asToday = (afters ?? []).filter((a) => new Date(a.due_at) <= eod);
  if (asToday[0]) live.push(`💙 Cliente ${asToday[0].customers?.name} precisa de pós-venda hoje${asToday.length > 1 ? ` (+${asToday.length - 1})` : ""}.`);
  if (me?.isManager) {
    for (const r of ranking ?? []) {
      const idle = r.last_activity ? Math.floor((Date.now() - new Date(r.last_activity).getTime()) / 864e5) : 99;
      if (idle >= 2) live.push(`⚠️ ${r.name.split(" ")[0]} está há ${idle} dias sem registrar prospecções.`);
    }
  } else if (me?.seller && ranking) {
    const sid = me.seller.id;
    const pos = ranking.findIndex((x) => x.seller_id === sid) + 1;
    live.push(`🏆 Você está em ${pos}º lugar no ranking.`);
  }

  async function markAll() {
    await supabase.from("notifications").update({ read: true }).eq("read", false);
    qc.invalidateQueries();
  }

  return (
    <div>
      <PageHeader title="🔔 Alertas" subtitle="O que precisa da sua atenção" action={<Button variant="outline" onClick={markAll} className="rounded-xl text-xs font-bold">Marcar como lidas</Button>} />
      <h2 className="mb-2 font-display font-bold">Agora</h2>
      <div className="mb-6 space-y-2">
        {live.length === 0 ? <Empty>Tudo em dia!</Empty> : live.map((t, i) => <Card key={i} className="p-3.5 text-sm font-semibold" style={{ animationDelay: `${i * 50}ms` }}>{t}</Card>)}
      </div>
      <h2 className="mb-2 font-display font-bold">Notificações</h2>
      <div className="space-y-2">
        {(notes ?? []).filter((n) => !/\bmetas?\b/i.test(n.title)).map((n) => (
          <Card key={n.id} className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3.5", !n.read && "border-primary/40 bg-accent/40")}>
            <span className="text-xl">{ICONS[n.icon ?? "bell"] ?? "🔔"}</span>
            <p className="text-sm font-semibold">{n.title}</p>
            <span className="text-[11px] text-muted-foreground">{fmtDate(n.created_at, true)}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
