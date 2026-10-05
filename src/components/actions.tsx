import { createContext, useContext, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INTERESTS, LEAD_STATUS, ORIGINS, AFTER_SALE_OUTCOMES } from "@/lib/constants";
import { recordActivity } from "@/lib/activity";
import { useMe } from "@/lib/session";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Kind = "lead" | "quick" | "followup" | "sale" | "aftersale";
type Preset = { customerId?: string; afterSaleId?: string; leadId?: string };
const Ctx = createContext<{ open: (k: Kind, p?: Preset) => void }>({ open: () => {} });
export const useActions = () => useContext(Ctx);

export function ActionsProvider({ children }: { children: ReactNode }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [preset, setPreset] = useState<Preset>({});
  const close = () => setKind(null);
  return (
    <Ctx.Provider value={{ open: (k, p) => { setPreset(p ?? {}); setKind(k); } }}>
      {children}
      <Dialog open={kind !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          {kind === "lead" && <LeadForm onDone={close} />}
          {kind === "quick" && <QuickForm onDone={close} />}
          {kind === "followup" && <FollowUpForm onDone={close} preset={preset} />}
          {kind === "sale" && <SaleForm onDone={close} preset={preset} />}
          {kind === "aftersale" && <AfterSaleForm onDone={close} preset={preset} />}
        </DialogContent>
      </Dialog>
    </Ctx.Provider>
  );
}

function useSellerTarget() {
  const { data: me } = useMe();
  const { data: sellers } = useQuery({
    queryKey: ["sellers-lite"],
    enabled: !!me?.isManager,
    queryFn: async () => (await supabase.from("sellers").select("id, name").eq("active", true).order("name")).data ?? [],
  });
  const [sellerId, setSellerId] = useState<string>("");
  const effective = me?.seller?.id ?? (sellerId || sellers?.[0]?.id || null);
  const picker = me?.isManager && !me.seller ? (
    <Field label="Vendedor responsável">
      <Select value={effective ?? ""} onValueChange={setSellerId}>
        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
        <SelectContent>{sellers?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
      </Select>
    </Field>
  ) : null;
  return { sellerId: effective, picker };
}

function useCustomers(sellerId: string | null) {
  return useQuery({
    queryKey: ["customers-lite", sellerId],
    queryFn: async () => {
      let q = supabase.from("customers").select("id, name").order("name").limit(300);
      if (sellerId) q = q.eq("seller_id", sellerId);
      return (await q).data ?? [];
    },
  });
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="space-y-1.5"><Label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</Label>{children}</div>;
}

function Chips({ options, value, onChange }: { options: Record<string, string>; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Object.entries(options).map(([k, l]) => (
        <button type="button" key={k} onClick={() => onChange(k)}
          className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95", value === k ? "border-primary bg-primary text-primary-foreground shadow-glow" : "bg-card hover:bg-accent")}>
          {l}
        </button>
      ))}
    </div>
  );
}

function CustomerSelect({ sellerId, value, onChange }: { sellerId: string | null; value: string; onChange: (v: string) => void }) {
  const { data } = useCustomers(sellerId);
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder="Escolha o cliente" /></SelectTrigger>
      <SelectContent>{data?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function LeadForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const { sellerId, picker } = useSellerTarget();
  const [f, setF] = useState({ name: "", phone: "", whatsapp: "", city: "", origin: "presencial", interest: "linha_nova", status: "novo_lead", next: "", notes: "", value: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name.trim()) return toast.error("Informe o nome do cliente");
    setBusy(true);
    const next = f.next ? new Date(f.next).toISOString() : null;
    const { data: c, error } = await supabase.from("customers").insert({
      name: f.name.trim(), phone: f.phone || null, whatsapp: f.whatsapp || f.phone || null, city: f.city || null,
      interest: f.interest, status: f.status, next_contact: next, last_contact: new Date().toISOString(), notes: f.notes || null,
      seller_id: sellerId ?? undefined,
    }).select("id").single();
    if (error || !c) { setBusy(false); return toast.error(error?.message ?? "Erro"); }
    const { data: lead } = await supabase.from("leads").insert({
      customer_id: c.id, origin: f.origin, interest: f.interest, status: f.status, value: Number(f.value) || 0, next_contact: next, notes: f.notes || null,
      seller_id: sellerId ?? undefined,
    }).select("id").single();
    if (next) await supabase.from("follow_ups").insert({ customer_id: c.id, lead_id: lead?.id, due_at: next, seller_id: sellerId ?? undefined });
    await recordActivity(qc, sellerId, { type: "prospeccao", customer_id: c.id, lead_id: lead?.id, channel: f.origin, result: f.status });
    setBusy(false);
    onDone();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader><DialogTitle className="font-display text-xl">+ Nova prospecção</DialogTitle><DialogDescription>Cadastre o lead e ganhe pontos.</DialogDescription></DialogHeader>
      {picker}
      <Field label="Nome do cliente"><Input value={f.name} onChange={(e) => set("name")(e.target.value)} placeholder="Ex.: Maria Fernandes" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Telefone"><Input value={f.phone} onChange={(e) => set("phone")(e.target.value)} inputMode="tel" /></Field>
        <Field label="WhatsApp"><Input value={f.whatsapp} onChange={(e) => set("whatsapp")(e.target.value)} inputMode="tel" /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Cidade"><Input value={f.city} onChange={(e) => set("city")(e.target.value)} /></Field>
        <Field label="Valor estimado (R$)"><Input value={f.value} onChange={(e) => set("value")(e.target.value)} inputMode="numeric" /></Field>
      </div>
      <Field label="Origem do lead"><Chips options={Object.fromEntries(Object.entries(ORIGINS).map(([k, v]) => [k, `${v.emoji} ${v.label}`]))} value={f.origin} onChange={set("origin")} /></Field>
      <Field label="Interesse"><Chips options={INTERESTS} value={f.interest} onChange={set("interest")} /></Field>
      <Field label="Status">
        <Select value={f.status} onValueChange={set("status")}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(LEAD_STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <Field label="Próximo contato"><Input type="datetime-local" value={f.next} onChange={(e) => set("next")(e.target.value)} /></Field>
      <Field label="Observações"><Textarea value={f.notes} onChange={(e) => set("notes")(e.target.value)} rows={2} /></Field>
      <Button disabled={busy} className="h-12 w-full rounded-xl text-base font-bold shadow-glow">Salvar prospecção · +5 pts</Button>
    </form>
  );
}

function QuickForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const { sellerId, picker } = useSellerTarget();
  const [channel, setChannel] = useState<string>("");
  const [name, setName] = useState("");
  const [interest, setInterest] = useState("linha_nova");
  const [result, setResult] = useState("interessado");
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    let customerId: string | null = null;
    if (name.trim()) {
      const { data } = await supabase.from("customers").insert({ name: name.trim(), interest, status: result, last_contact: new Date().toISOString(), seller_id: sellerId ?? undefined }).select("id").single();
      customerId = data?.id ?? null;
      if (customerId) await supabase.from("leads").insert({ customer_id: customerId, origin: channel, interest, status: result, seller_id: sellerId ?? undefined });
    }
    const type = channel === "cliente_antigo" ? "recuperacao" : channel === "indicacao" ? "indicacao" : "prospeccao";
    await recordActivity(qc, sellerId, { type, customer_id: customerId, channel, result });
    setBusy(false);
    onDone();
  }
  if (!channel) {
    return (
      <div className="space-y-4">
        <DialogHeader><DialogTitle className="font-display text-xl">Registrar prospecção</DialogTitle><DialogDescription>Você abordou um cliente?</DialogDescription></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(ORIGINS).map(([k, v], i) => (
            <button key={k} onClick={() => setChannel(k)} style={{ animationDelay: `${i * 40}ms` }}
              className="animate-pop flex flex-col items-center gap-1 rounded-2xl border bg-card p-4 font-semibold shadow-card transition-transform hover:border-primary active:scale-95">
              <span className="text-3xl">{v.emoji}</span><span className="text-sm">{v.label}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <DialogHeader><DialogTitle className="font-display text-xl">{ORIGINS[channel].emoji} {ORIGINS[channel].label}</DialogTitle><DialogDescription>Rapidinho: cliente, interesse e resultado.</DialogDescription></DialogHeader>
      {picker}
      <Field label="Cliente (opcional)"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do cliente" /></Field>
      <Field label="Interesse"><Chips options={INTERESTS} value={interest} onChange={setInterest} /></Field>
      <Field label="Resultado"><Chips options={{ interessado: "Interessado", proposta_enviada: "Proposta enviada", follow_up: "Retornar depois", venda_realizada: "Venda!", sem_interesse: "Sem interesse" }} value={result} onChange={setResult} /></Field>
      <Button disabled={busy} onClick={submit} className="h-12 w-full rounded-xl text-base font-bold shadow-glow">REGISTRAR + GANHAR PONTOS 🚀</Button>
    </div>
  );
}

function FollowUpForm({ onDone, preset }: { onDone: () => void; preset: Preset }) {
  const qc = useQueryClient();
  const { sellerId, picker } = useSellerTarget();
  const [customer, setCustomer] = useState(preset.customerId ?? "");
  const [channel, setChannel] = useState("whatsapp");
  const [notes, setNotes] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!customer) return toast.error("Escolha o cliente");
    setBusy(true);
    await supabase.from("follow_ups").update({ done: true }).eq("customer_id", customer).eq("done", false);
    if (next) await supabase.from("follow_ups").insert({ customer_id: customer, due_at: new Date(next).toISOString(), seller_id: sellerId ?? undefined });
    await supabase.from("customers").update({ last_contact: new Date().toISOString(), next_contact: next ? new Date(next).toISOString() : null }).eq("id", customer);
    await recordActivity(qc, sellerId, { type: "follow_up", customer_id: customer, channel, notes });
    setBusy(false);
    onDone();
  }
  return (
    <div className="space-y-4">
      <DialogHeader><DialogTitle className="font-display text-xl">+ Follow-up</DialogTitle><DialogDescription>Registre o retorno ao cliente · +10 pts</DialogDescription></DialogHeader>
      {picker}
      <Field label="Cliente"><CustomerSelect sellerId={sellerId} value={customer} onChange={setCustomer} /></Field>
      <Field label="Canal"><Chips options={{ whatsapp: "📱 WhatsApp", ligacao: "📞 Ligação", presencial: "👤 Presencial" }} value={channel} onChange={setChannel} /></Field>
      <Field label="Próximo contato"><Input type="datetime-local" value={next} onChange={(e) => setNext(e.target.value)} /></Field>
      <Field label="Observações"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} /></Field>
      <Button disabled={busy} onClick={submit} className="h-12 w-full rounded-xl font-bold shadow-glow">Registrar follow-up</Button>
    </div>
  );
}

const PRODUCTS: Record<string, string> = { aparelho: "Aparelho", controle: "Controle", pos_pago: "Pós-pago", acessorios: "Acessórios", seguro: "Seguro", upgrade: "Upgrade", internet: "Internet" };

function SaleForm({ onDone, preset }: { onDone: () => void; preset: Preset }) {
  const qc = useQueryClient();
  const { sellerId, picker } = useSellerTarget();
  const [customer, setCustomer] = useState(preset.customerId ?? "");
  const [category, setCategory] = useState("aparelho");
  const [product, setProduct] = useState("");
  const [amount, setAmount] = useState("");
  const [fromP, setFromP] = useState("sim");
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!customer || !product || !amount) return toast.error("Preencha cliente, produto e valor");
    setBusy(true);
    const { data: sale, error } = await supabase.from("sales").insert({ customer_id: customer, category, product, amount: Number(amount), from_prospection: fromP === "sim", seller_id: sellerId ?? undefined }).select("id").single();
    if (error) { setBusy(false); return toast.error(error.message); }
    const due = new Date(); due.setDate(due.getDate() + 7);
    await supabase.from("after_sales").insert({ customer_id: customer, sale_id: sale.id, due_at: due.toISOString(), seller_id: sellerId ?? undefined });
    await supabase.from("customers").update({ status: "venda_realizada", last_contact: new Date().toISOString() }).eq("id", customer);
    await supabase.from("leads").update({ status: "venda_realizada" }).eq("customer_id", customer);
    await recordActivity(qc, sellerId, { type: "venda", customer_id: customer, result: product });
    setBusy(false);
    onDone();
  }
  return (
    <div className="space-y-4">
      <DialogHeader><DialogTitle className="font-display text-xl">+ Venda</DialogTitle><DialogDescription>Venda originada da prospecção vale +50 pts</DialogDescription></DialogHeader>
      {picker}
      <Field label="Cliente"><CustomerSelect sellerId={sellerId} value={customer} onChange={setCustomer} /></Field>
      <Field label="Categoria"><Chips options={PRODUCTS} value={category} onChange={setCategory} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Produto"><Input value={product} onChange={(e) => setProduct(e.target.value)} placeholder="Galaxy S26" /></Field>
        <Field label="Valor (R$)"><Input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" /></Field>
      </div>
      <Field label="Originada da prospecção?"><Chips options={{ sim: "Sim", nao: "Não" }} value={fromP} onChange={setFromP} /></Field>
      <Button disabled={busy} onClick={submit} className="h-12 w-full rounded-xl font-bold shadow-glow">Registrar venda 💰</Button>
    </div>
  );
}

function AfterSaleForm({ onDone, preset }: { onDone: () => void; preset: Preset }) {
  const qc = useQueryClient();
  const { sellerId, picker } = useSellerTarget();
  const [customer, setCustomer] = useState(preset.customerId ?? "");
  const [outcome, setOutcome] = useState("satisfeito");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(newOpp: boolean) {
    if (!customer) return toast.error("Escolha o cliente");
    setBusy(true);
    if (preset.afterSaleId) await supabase.from("after_sales").update({ done_at: new Date().toISOString(), outcome, notes }).eq("id", preset.afterSaleId);
    else await supabase.from("after_sales").insert({ customer_id: customer, done_at: new Date().toISOString(), outcome, notes, seller_id: sellerId ?? undefined });
    await recordActivity(qc, sellerId, { type: "pos_venda", customer_id: customer, result: outcome, notes });
    if (outcome === "indicacao") await recordActivity(qc, sellerId, { type: "indicacao", customer_id: customer });
    if (newOpp) {
      await supabase.from("leads").insert({ customer_id: customer, origin: "cliente_antigo", interest: outcome === "interesse_acessorio" ? "acessorios" : "outro", status: "interessado", notes: "Gerada no pós-venda", seller_id: sellerId ?? undefined });
      toast.success("Nova oportunidade criada no funil!");
    }
    setBusy(false);
    onDone();
  }
  return (
    <div className="space-y-4">
      <DialogHeader><DialogTitle className="font-display text-xl">💙 Pós-venda</DialogTitle><DialogDescription>“Como foi sua experiência?”</DialogDescription></DialogHeader>
      {picker}
      {!preset.customerId && <Field label="Cliente"><CustomerSelect sellerId={sellerId} value={customer} onChange={setCustomer} /></Field>}
      <Field label="Resultado"><Chips options={AFTER_SALE_OUTCOMES} value={outcome} onChange={setOutcome} /></Field>
      <Field label="Observações"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} /></Field>
      <div className="grid gap-2">
        <Button disabled={busy} onClick={() => save(false)} className="h-12 rounded-xl font-bold shadow-glow">Registrar pós-venda · +15 pts</Button>
        <Button disabled={busy} variant="outline" onClick={() => save(true)} className="h-12 rounded-xl font-bold">GERAR NOVA OPORTUNIDADE</Button>
      </div>
    </div>
  );
}
