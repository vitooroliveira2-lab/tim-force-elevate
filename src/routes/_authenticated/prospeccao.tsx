import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Phone, Plus, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";
import { usePendingFollowUps } from "@/lib/queries";
import { useActions } from "@/components/actions";
import { Card, Empty, PageHeader } from "@/components/kit";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INTERESTS, LEAD_STATUS, ORIGINS, brl, fmtDate, leadStatusLabel } from "@/lib/constants";
import { recordActivity } from "@/lib/activity";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/prospeccao")({
  head: () => ({ meta: [{ title: "Minha prospecção — TIM FORCE" }, { name: "description", content: "Leads, follow-ups e registro rápido de abordagens." }, { property: "og:title", content: "Minha prospecção — TIM FORCE" }, { property: "og:description", content: "Leads, follow-ups e registro rápido de abordagens." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ProspeccaoPage,
});

function ProspeccaoPage() {
  const { data: me } = useMe();
  const { open } = useActions();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("todos");
  const { data: leads, isLoading } = useQuery({
    queryKey: ["leads"],
    queryFn: async () =>
      (await supabase.from("leads").select("id, status, interest, origin, value, next_contact, created_at, customer_id, seller_id, customers(name, whatsapp, phone), sellers(name)").order("created_at", { ascending: false }).limit(300)).data ?? [],
  });
  const { data: fus } = usePendingFollowUps();
  const shown = (leads ?? []).filter((l) => filter === "todos" || l.status === filter);

  async function changeStatus(lead: NonNullable<typeof leads>[number], status: string) {
    if (status === "venda_realizada" || status === "visita_agendada") return open("followup", { customerId: lead.customer_id ?? undefined });
    await supabase.from("leads").update({ status, updated_at: new Date().toISOString() }).eq("id", lead.id);
    if (lead.customer_id) await supabase.from("customers").update({ status, last_contact: new Date().toISOString() }).eq("id", lead.customer_id);
    if (status === "primeiro_contato") await recordActivity(qc, me?.seller?.id, { type: "primeiro_contato", customer_id: lead.customer_id, lead_id: lead.id, seller_id: lead.seller_id });
    else if (status === "follow_up") await recordActivity(qc, me?.seller?.id, { type: "follow_up", customer_id: lead.customer_id, lead_id: lead.id, seller_id: lead.seller_id });
    else qc.invalidateQueries();
  }

  return (
    <div>
      <PageHeader title={me?.isManager ? "Prospecção da equipe" : "Minha prospecção"} subtitle="Prospectar → Conectar → Vender" />
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <button onClick={() => open("lead")} className="flex h-16 items-center justify-center gap-2 rounded-2xl bg-hero font-display text-lg font-extrabold text-primary-foreground shadow-glow transition-transform active:scale-[0.98]">
          <Plus className="h-6 w-6" /> NOVA PROSPECÇÃO
        </button>
        <button onClick={() => open("quick")} className="flex h-16 items-center justify-center gap-2 rounded-2xl border-2 border-primary bg-card font-display text-lg font-extrabold text-primary transition-transform active:scale-[0.98]">
          <Zap className="h-6 w-6" /> PROSPECÇÃO RÁPIDA
        </button>
      </div>

      <Tabs defaultValue="leads">
        <TabsList className="mb-4 h-11 rounded-xl">
          <TabsTrigger value="leads" className="rounded-lg px-4 font-bold">Leads ({leads?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="fu" className="rounded-lg px-4 font-bold">Follow-ups ({fus?.length ?? 0})</TabsTrigger>
        </TabsList>
        <TabsContent value="leads">
          <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {[["todos", "Todos"], ...Object.entries(LEAD_STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => (
              <button key={k} onClick={() => setFilter(k)} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold", filter === k ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{l}</button>
            ))}
          </div>
          {isLoading ? <div className="h-40 animate-pulse rounded-2xl bg-muted" /> : shown.length === 0 ? <Empty>Nenhum lead aqui ainda. Que tal uma nova prospecção?</Empty> : (
            <div className="grid gap-3 md:grid-cols-2">
              {shown.map((l, i) => (
                <Card key={l.id} className="p-3.5" style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <div className="min-w-0">
                      {l.customer_id ? (
                        <Link to="/clientes/$id" params={{ id: l.customer_id }} className="truncate font-bold hover:text-primary">{l.customers?.name}</Link>
                      ) : <p className="font-bold">—</p>}
                      <p className="text-xs text-muted-foreground">
                        {ORIGINS[l.origin ?? ""]?.emoji} {ORIGINS[l.origin ?? ""]?.label} · {INTERESTS[l.interest ?? ""] ?? l.interest} · 
                      </p>
                      {me?.isManager && <p className="text-xs font-semibold text-primary">{l.sellers?.name}</p>}
                    </div>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", LEAD_STATUS[l.status]?.tone)}>{leadStatusLabel(l.status)}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2">
                    <Select value={LEAD_STATUS[l.status] ? l.status : "interessado"} onValueChange={(v) => changeStatus(l, v)}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{Object.entries(LEAD_STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
                    </Select>
                    {l.customers?.whatsapp && <a href={`https://wa.me/55${l.customers.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center rounded-lg bg-success/15 text-success" aria-label="WhatsApp"><MessageCircle className="h-4 w-4" /></a>}
                    {l.customers?.phone && <a href={`tel:${l.customers.phone}`} className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground" aria-label="Ligar"><Phone className="h-4 w-4" /></a>}
                  </div>
                  {l.next_contact && <p className="mt-2 text-[11px] font-semibold text-muted-foreground">Próximo contato: {fmtDate(l.next_contact, true)}</p>}
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="fu">
          {(fus ?? []).length === 0 ? <Empty>Nenhum follow-up pendente. 👏</Empty> : (
            <div className="space-y-2">
              {(fus ?? []).map((f) => {
                const late = new Date(f.due_at) < new Date();
                return (
                  <Card key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3.5">
                    <div className="min-w-0">
                      <p className="truncate font-bold">{f.customers?.name}</p>
                      <p className={cn("text-xs font-semibold", late ? "text-destructive" : "text-muted-foreground")}>{late ? "Atrasado · " : ""}{fmtDate(f.due_at, true)} · {INTERESTS[f.customers?.interest ?? ""] ?? ""}</p>
                    </div>
                    <button onClick={() => open("followup", { customerId: f.customer_id ?? undefined })} className="rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">Fazer follow-up</button>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
