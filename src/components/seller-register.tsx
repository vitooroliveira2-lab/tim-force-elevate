import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { CalendarCheck, HeartHandshake, ShoppingBag, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";
import { recordActivity } from "@/lib/activity";
import { celebrate, floatPoints } from "@/lib/fx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Kind = "prospeccao" | "pos_venda";
type Outcome = "vendido" | "sem_interesse" | "visita_agendada";
const schema = z.object({
  name: z.string().trim().min(2, "Informe o nome do cliente").max(100),
  phone: z.string().transform((v) => v.replace(/\D/g, "")).pipe(z.string().min(10, "Informe um telefone válido").max(11)),
  cpf: z.string().transform((v) => v.replace(/\D/g, "")).pipe(z.string().length(11, "O CPF deve ter 11 dígitos")),
  product: z.string().trim().min(2, "Informe o produto ofertado").max(120),
  outcome: z.enum(["vendido", "sem_interesse", "visita_agendada"]),
});

function validCpf(value: string) {
  if (/^(\d)\1{10}$/.test(value)) return false;
  const digit = (size: number) => {
    const sum = Array.from(value.slice(0, size)).reduce((acc, n, i) => acc + Number(n) * (size + 1 - i), 0);
    return ((sum * 10) % 11) % 10;
  };
  return digit(9) === Number(value[9]) && digit(10) === Number(value[10]);
}

const outcomes = [
  { value: "vendido", label: "Vendido", icon: ShoppingBag, tone: "text-success border-success bg-success/10", response: "Venda registrada! 🎉" },
  { value: "sem_interesse", label: "Sem interesse", icon: XCircle, tone: "text-muted-foreground border-muted-foreground bg-muted", response: "Contato registrado 💙" },
  { value: "visita_agendada", label: "Visita agendada", icon: CalendarCheck, tone: "text-primary border-primary bg-accent", response: "Visita agendada! 📅" },
] as const;

export function SellerRegister() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [kind, setKind] = useState<Kind | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [reaction, setReaction] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [product, setProduct] = useState("");
  const [visitAt, setVisitAt] = useState("");
  const [amount, setAmount] = useState("");

  const close = () => { setKind(null); setOutcome(null); setReaction(null); setName(""); setPhone(""); setCpf(""); setProduct(""); setVisitAt(""); setAmount(""); };
  const selectOutcome = (next: Outcome) => {
    setOutcome(next); setReaction(next);
    window.setTimeout(() => setReaction(null), 1250);
  };

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const result = schema.safeParse({ name, phone, cpf, product, outcome });
    if (!result.success) return toast.error(result.error.issues[0]?.message ?? "Confira os campos");
    if (!validCpf(result.data.cpf)) return toast.error("Informe um CPF válido");
    if (outcome === "visita_agendada" && (!visitAt || new Date(visitAt) <= new Date())) return toast.error("Escolha uma data futura para a visita");
    if (outcome === "vendido" && (!Number.isFinite(Number(amount.replace(",", "."))) || Number(amount.replace(",", ".")) <= 0)) return toast.error("Informe o valor da venda");
    const sellerId = me?.seller?.id;
    if (!sellerId || !kind) return toast.error("Aguarde o carregamento da sua conta");
    setBusy(true);
    try {
      const { data: existing, error: lookupError } = await supabase.from("customers").select("id").eq("cpf", result.data.cpf).eq("seller_id", sellerId).maybeSingle();
      if (lookupError) throw lookupError;
      const fields = { name: result.data.name, phone: result.data.phone, cpf: result.data.cpf, interest: result.data.product, status: outcome === "vendido" ? "venda_realizada" : outcome === "sem_interesse" ? "sem_interesse" : "follow_up", last_contact: new Date().toISOString(), next_contact: outcome === "visita_agendada" ? new Date(visitAt).toISOString() : null };
      const customer = existing
        ? await supabase.from("customers").update(fields).eq("id", existing.id).select("id").single()
        : await supabase.from("customers").insert({ ...fields, seller_id: sellerId }).select("id").single();
      if (customer.error || !customer.data) throw customer.error ?? new Error("Cliente não salvo");
      const customerId = customer.data.id;
      if (kind === "prospeccao") {
        const { error } = await supabase.from("leads").insert({ customer_id: customerId, seller_id: sellerId, interest: result.data.product, status: fields.status, origin: "presencial" });
        if (error) throw error;
      } else {
        const { data: pending, error } = await supabase.from("follow_ups").select("id").eq("customer_id", customerId).eq("seller_id", sellerId).eq("done", false).order("due_at").limit(1);
        if (error) throw error;
        if (pending?.[0]) {
          const { error: updateError } = await supabase.from("follow_ups").update({ done: true }).eq("id", pending[0].id);
          if (updateError) throw updateError;
        }
        const { data: afterPending, error: afterLookupError } = await supabase.from("after_sales").select("id").eq("customer_id", customerId).eq("seller_id", sellerId).is("done_at", null).order("due_at").limit(1);
        if (afterLookupError) throw afterLookupError;
        if (afterPending?.[0]) {
          const { error: afterUpdateError } = await supabase.from("after_sales").update({ done_at: new Date().toISOString(), outcome, notes: result.data.product }).eq("id", afterPending[0].id);
          if (afterUpdateError) throw afterUpdateError;
        }
        if (!await recordActivity(qc, sellerId, { customer_id: customerId, type: "follow_up", result: outcome, notes: result.data.product })) throw new Error("Não foi possível registrar o follow-up");
      }
      if (outcome === "visita_agendada") {
        const { error } = await supabase.from("follow_ups").insert({ customer_id: customerId, seller_id: sellerId, due_at: new Date(visitAt).toISOString(), notes: `Visita agendada · ${result.data.product}` });
        if (error) throw error;
      }
      if (outcome === "vendido") {
        const { data: sale, error } = await supabase.from("sales").insert({ customer_id: customerId, seller_id: sellerId, product: result.data.product, category: "outro", amount: Number(amount.replace(",", ".")), from_prospection: kind === "prospeccao" }).select("id").single();
        if (error || !sale) throw error ?? new Error("Venda não salva");
        const due = new Date(); due.setDate(due.getDate() + 7);
        const { error: afterError } = await supabase.from("after_sales").insert({ customer_id: customerId, seller_id: sellerId, sale_id: sale.id, due_at: due.toISOString() });
        if (afterError) throw afterError;
      }
      if (kind === "prospeccao") {
        if (!await recordActivity(qc, sellerId, { type: "prospeccao", customer_id: customerId, result: outcome, notes: result.data.product })) throw new Error("Não foi possível registrar a prospecção");
      } else {
        if (!await recordActivity(qc, sellerId, { type: "pos_venda", customer_id: customerId, result: outcome, notes: result.data.product })) throw new Error("Não foi possível registrar o pós-venda");
      }
      if (outcome === "vendido" || outcome === "visita_agendada") {
        const type = outcome === "vendido" ? "venda" : "agendamento";
        if (!await recordActivity(qc, sellerId, { type, customer_id: customerId, result: outcome })) throw new Error("Não foi possível concluir a atividade");
      }
      if (outcome === "vendido") celebrate();
      floatPoints(outcomes.find((o) => o.value === outcome)?.response ?? "Registrado!");
      qc.invalidateQueries();
      close();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar o registro");
    } finally { setBusy(false); }
  }

  return <>
    <div className="grid grid-cols-2 gap-3">
      <Button onClick={() => setKind("prospeccao")} className="h-auto min-h-20 flex-col gap-1 rounded-lg text-sm font-bold shadow-glow"><ShoppingBag className="h-5 w-5" />Registrar prospecção</Button>
      <Button onClick={() => setKind("pos_venda")} variant="outline" className="h-auto min-h-20 flex-col gap-1 whitespace-normal rounded-lg text-center text-sm font-bold"><HeartHandshake className="h-5 w-5" />Registrar pós-venda / follow-up</Button>
    </div>
    <Dialog open={kind !== null} onOpenChange={(open) => !open && !busy && close()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle>{kind === "prospeccao" ? "Registrar prospecção" : "Registrar pós-venda / follow-up"}</DialogTitle><DialogDescription>Cliente e resultado do contato</DialogDescription></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-1"><Label htmlFor="register-name">Nome do cliente</Label><Input id="register-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required autoComplete="name" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label htmlFor="register-phone">Telefone</Label><Input id="register-phone" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" maxLength={18} required autoComplete="tel" /></div>
            <div className="space-y-1"><Label htmlFor="register-cpf">CPF</Label><Input id="register-cpf" value={cpf} onChange={(e) => setCpf(e.target.value)} inputMode="numeric" maxLength={14} required /></div>
          </div>
          <div className="space-y-1"><Label htmlFor="register-product">Produto ofertado</Label><Input id="register-product" value={product} onChange={(e) => setProduct(e.target.value)} maxLength={120} required /></div>
          <fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold">Resultado</legend>
            <div className="grid grid-cols-3 gap-2">{outcomes.map((option) => <Button key={option.value} type="button" variant="outline" aria-pressed={outcome === option.value} onClick={() => selectOutcome(option.value)} className={cn("h-20 flex-col gap-1 whitespace-normal border text-center text-xs", outcome === option.value && option.tone)}><option.icon className="h-5 w-5 shrink-0" />{option.label}</Button>)}</div>
          </fieldset>
          {outcome === "visita_agendada" && <div className="space-y-1"><Label htmlFor="register-visit">Data e hora da visita</Label><Input id="register-visit" type="datetime-local" value={visitAt} onChange={(e) => setVisitAt(e.target.value)} required /></div>}
          {outcome === "vendido" && <div className="space-y-1"><Label htmlFor="register-amount">Valor da venda (R$)</Label><Input id="register-amount" type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required /></div>}
          {reaction && <div role="status" className="animate-pop text-center font-display text-lg font-bold text-primary" key={reaction}>{outcomes.find((o) => o.value === reaction)?.response}</div>}
          <Button type="submit" disabled={busy || !outcome} className="h-12 w-full font-bold">{busy ? "Salvando..." : "Salvar registro"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}