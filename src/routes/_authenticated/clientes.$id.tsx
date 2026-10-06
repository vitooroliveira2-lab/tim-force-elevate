import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MessageCircle, Phone, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, Card, PageHeader } from "@/components/kit";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useActions } from "@/components/actions";
import { ACTIVITY_TYPES, INTERESTS, LEAD_STATUS, fmtDate, leadStatusLabel } from "@/lib/constants";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/clientes/$id")({
  head: () => ({ meta: [{ title: "Cliente — TIM FORCE" }, { name: "description", content: "Ficha e timeline do cliente." }, { property: "og:title", content: "Cliente — TIM FORCE" }, { property: "og:description", content: "Ficha e timeline do cliente." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ClientePage,
});

function ClientePage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { open } = useActions();
  const { data: c } = useQuery({
    queryKey: ["customer", id],
    queryFn: async () => (await supabase.from("customers").select("*, sellers(name, avatar_color)").eq("id", id).maybeSingle()).data,
  });
  const { data: timeline } = useQuery({
    queryKey: ["customer-timeline", id],
    queryFn: async () => (await supabase.from("activities").select("id, type, channel, result, notes, points, created_at").eq("customer_id", id).order("created_at", { ascending: false }).limit(100)).data ?? [],
  });
  const [f, setF] = useState<Record<string, string>>({});
  useEffect(() => {
    if (c) setF({ name: c.name, phone: c.phone ?? "", whatsapp: c.whatsapp ?? "", city: c.city ?? "", birth_date: c.birth_date ?? "", interest: c.interest ?? "outro", status: LEAD_STATUS[c.status] ? c.status : "interessado", notes: c.notes ?? "", next_contact: c.next_contact ? c.next_contact.slice(0, 16) : "" });
  }, [c]);

  if (!c) return <div className="h-64 animate-pulse rounded-3xl bg-muted" />;

  async function save() {
    const { error } = await supabase.from("customers").update({
      name: f.name, phone: f.phone || null, whatsapp: f.whatsapp || null, city: f.city || null, birth_date: f.birth_date || null,
      interest: f.interest, status: f.status, notes: f.notes || null, next_contact: f.next_contact ? new Date(f.next_contact).toISOString() : null,
    }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Cliente atualizado");
    qc.invalidateQueries();
  }
  async function remove() {
    if (!confirm("Excluir este cliente?")) return;
    await supabase.from("customers").delete().eq("id", id);
    qc.invalidateQueries();
    navigate({ to: "/clientes" });
  }
  const set = (k: string) => (v: string) => setF((s) => ({ ...s, [k]: v }));

  return (
    <div>
      <Link to="/clientes" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Clientes</Link>
      <PageHeader title={<span className="flex items-center gap-3"><Avatar name={c.name} color={c.sellers?.avatar_color} size={44} />{c.name}</span>} subtitle={`Responsável: ${c.sellers?.name ?? "—"}`} />
      <div className="mb-4 flex flex-wrap gap-2">
        {c.whatsapp && <a href={`https://wa.me/55${c.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-xl bg-success px-3 py-2 text-sm font-bold text-primary-foreground"><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
        {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-1 rounded-xl bg-accent px-3 py-2 text-sm font-bold text-accent-foreground"><Phone className="h-4 w-4" /> Ligar</a>}
        <button onClick={() => open("followup", { customerId: id })} className="rounded-xl border bg-card px-3 py-2 text-sm font-bold">🔁 Follow-up</button>
        <button onClick={() => open("sale", { customerId: id })} className="rounded-xl border bg-card px-3 py-2 text-sm font-bold">💰 Venda</button>
        <button onClick={() => open("aftersale", { customerId: id })} className="rounded-xl border bg-card px-3 py-2 text-sm font-bold">💙 Pós-venda</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card className="space-y-3">
          <h2 className="font-display text-lg font-bold">Dados</h2>
          <div className="grid grid-cols-2 gap-3">
            <F l="Nome"><Input value={f.name ?? ""} onChange={(e) => set("name")(e.target.value)} /></F>
            <F l="Cidade"><Input value={f.city ?? ""} onChange={(e) => set("city")(e.target.value)} /></F>
            <F l="Telefone"><Input value={f.phone ?? ""} onChange={(e) => set("phone")(e.target.value)} /></F>
            <F l="WhatsApp"><Input value={f.whatsapp ?? ""} onChange={(e) => set("whatsapp")(e.target.value)} /></F>
            <F l="Nascimento"><Input type="date" value={f.birth_date ?? ""} onChange={(e) => set("birth_date")(e.target.value)} /></F>
            <F l="Próximo contato"><Input type="datetime-local" value={f.next_contact ?? ""} onChange={(e) => set("next_contact")(e.target.value)} /></F>
            <F l="Plano TIM"><Input value={f.interest ?? ""} onChange={(e) => set("interest")(e.target.value)} /></F>
            <F l="Status">
              <Select value={f.status} onValueChange={set("status")}><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(LEAD_STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent></Select>
            </F>
          </div>
          <F l="Observações"><Textarea value={f.notes ?? ""} onChange={(e) => set("notes")(e.target.value)} rows={3} /></F>
          <p className="text-xs text-muted-foreground">Último contato: {fmtDate(c.last_contact, true)}</p>
          <div className="flex gap-2">
            <Button onClick={save} className="flex-1 rounded-xl font-bold">Salvar</Button>
            <Button variant="outline" onClick={remove} className="rounded-xl text-destructive" aria-label="Excluir"><Trash2 className="h-4 w-4" /></Button>
          </div>
        </Card>
        <Card>
          <h2 className="mb-4 font-display text-lg font-bold">Timeline</h2>
          {(timeline ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Sem histórico ainda.</p> : (
            <ol className="relative space-y-4 border-l-2 border-accent pl-5">
              {(timeline ?? []).map((t) => (
                <li key={t.id} className="relative">
                  <span className="absolute -left-[29px] grid h-6 w-6 place-items-center rounded-full bg-card text-sm ring-2 ring-accent">{ACTIVITY_TYPES[t.type]?.emoji ?? "•"}</span>
                  <p className="text-xs font-bold text-muted-foreground">{fmtDate(t.created_at, true)}</p>
                  <p className="font-semibold">{ACTIVITY_TYPES[t.type]?.label ?? t.type}{t.points ? <span className="ml-2 text-xs font-bold text-primary">+{t.points} pts</span> : null}</p>
                  {(t.result || t.notes) && <p className="text-sm text-muted-foreground">{[t.result === "venda_indicacao_followup" ? "Venda por indicação no follow-up" : t.result ? leadStatusLabel(t.result) : null, t.notes].filter(Boolean).join(" · ")}</p>}
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}

function F({ l, children }: { l: string; children: React.ReactNode }) {
  return <div className="space-y-1"><Label className="text-[11px] font-bold uppercase text-muted-foreground">{l}</Label>{children}</div>;
}
