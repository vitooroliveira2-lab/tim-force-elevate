import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, PageHeader } from "@/components/kit";
import { LEAD_STATUS, brl, leadStatusLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/funil")({
  head: () => ({ meta: [{ title: "Funil de vendas — TIM FORCE" }, { name: "description", content: "Da prospecção à venda: quantidade e valor por etapa." }, { property: "og:title", content: "Funil de vendas — TIM FORCE" }, { property: "og:description", content: "Da prospecção à venda: quantidade e valor por etapa." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: FunilPage,
});

const STAGES = [
  { key: "prosp", label: "PROSPECÇÕES", statuses: [...Object.keys(LEAD_STATUS), "novo_lead", "primeiro_contato", "proposta_enviada", "follow_up", "perdido"] },
  { key: "cont", label: "CONTATADOS", statuses: ["primeiro_contato", "interessado", "proposta_enviada", "follow_up", "venda_realizada", "sem_interesse", "perdido"] },
  { key: "int", label: "INTERESSADOS", statuses: ["visita_agendada", "interessado", "proposta_enviada", "follow_up", "venda_realizada"] },
  { key: "prop", label: "PROPOSTAS", statuses: ["proposta_enviada", "follow_up", "venda_realizada"] },
  { key: "neg", label: "VISITAS AGENDADAS", statuses: ["visita_agendada", "follow_up", "venda_realizada"] },
  { key: "venda", label: "VENDAS", statuses: ["venda_realizada"] },
];

function FunilPage() {
  const [sel, setSel] = useState("venda");
  const { data: leads } = useQuery({
    queryKey: ["funnel-leads"],
    queryFn: async () => (await supabase.from("leads").select("id, status, value, customer_id, customers(name)").limit(1000)).data ?? [],
  });
  const stages = STAGES.map((s) => {
    const list = (leads ?? []).filter((l) => s.statuses.includes(l.status));
    return { ...s, list, count: list.length, value: list.reduce((a, l) => a + Number(l.value), 0) };
  });
  const max = stages[0]?.count || 1;
  const active = stages.find((s) => s.key === sel);

  return (
    <div>
      <PageHeader title="Funil de vendas" subtitle="Toque em uma etapa para ver os clientes" />
      <div className="mx-auto max-w-2xl space-y-1.5">
        {stages.map((s, i) => {
          const w = 40 + (s.count / max) * 60;
          const prev = stages[i - 1];
          return (
            <div key={s.key}>
              {prev && <p className="text-center text-[11px] font-bold text-muted-foreground">↓ {prev.count ? Math.round((s.count / prev.count) * 100) : 0}%</p>}
              <button onClick={() => setSel(s.key)} style={{ width: `${w}%`, animationDelay: `${i * 80}ms` }}
                className={cn("mx-auto flex animate-rise items-center justify-between rounded-2xl px-4 py-3 text-primary-foreground transition-all hover:scale-[1.02]",
                  sel === s.key ? "bg-tim-red shadow-glow" : "bg-hero")}>
                <span className="text-left text-[11px] font-extrabold tracking-widest sm:text-xs">{s.label}</span>
                <span className="text-right"><span className="block font-display text-xl font-extrabold">{s.count}</span><span className="block text-[10px] opacity-80">{brl(s.value)}</span></span>
              </button>
            </div>
          );
        })}
      </div>
      {active && (
        <Card className="mx-auto mt-6 max-w-2xl">
          <h2 className="mb-3 font-display font-bold">{active.label} · {active.count} clientes</h2>
          <ul className="max-h-96 divide-y overflow-y-auto">
            {active.list.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                {l.customer_id ? <Link to="/clientes/$id" params={{ id: l.customer_id }} className="truncate font-semibold hover:text-primary">{l.customers?.name}</Link> : <span>—</span>}
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold", LEAD_STATUS[l.status]?.tone)}>{leadStatusLabel(l.status)}</span>
                <span className="shrink-0 text-xs font-bold">{brl(Number(l.value))}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
