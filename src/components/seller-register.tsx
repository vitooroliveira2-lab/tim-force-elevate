import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, HeartHandshake, ShoppingBag, XCircle, UserCheck, PhoneMissed } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";
import { ORIGINS, levelFor } from "@/lib/constants";
import { celebrate, floatPoints, celebrateReferral } from "@/lib/fx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Kind = "prospeccao" | "follow_up" | "pos_venda";
type Outcome = "interessado" | "sem_interesse" | "nao_retornou" | "visita_agendada" | "venda_realizada";
const outcomes = [
  { value: "interessado", label: "Interessado", icon: UserCheck, tone: "text-primary border-primary bg-accent", response: "Novo interesse! 💙" },
  { value: "sem_interesse", label: "Não tem interesse", icon: XCircle, tone: "text-muted-foreground border-muted-foreground bg-muted", response: "Contato registrado 💙" },
  { value: "nao_retornou", label: "Não retornou contato", icon: PhoneMissed, tone: "text-muted-foreground border-muted-foreground bg-muted", response: "Retorno registrado 📞" },
  { value: "visita_agendada", label: "Visita agendada", icon: CalendarCheck, tone: "text-primary border-primary bg-accent", response: "Visita agendada! 📅" },
  { value: "venda_realizada", label: "Venda feita", icon: ShoppingBag, tone: "text-success border-success bg-success/10", response: "Venda registrada! 🎉" },
] as const;
function validCpf(value: string) {
  if (!value) return true;
  if (value.length !== 11 || /^(\d)\1{10}$/.test(value)) return false;
  const digit = (size: number) => ((Array.from(value.slice(0, size)).reduce((acc, n, i) => acc + Number(n) * (size + 1 - i), 0) * 10) % 11) % 10;
  return digit(9) === Number(value[9]) && digit(10) === Number(value[10]);
}
function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return <div className="space-y-1"><Label htmlFor={id}>{label}</Label>{children}</div>;
}
export function ContactForm({ kind, customerId, onDone }: { kind: Kind; customerId?: string; onDone: () => void }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [seller, setSeller] = useState("");
  const { data: sellers } = useQuery({ queryKey: ["sellers-lite"], enabled: !!me?.isManager, queryFn: async () => (await supabase.from("sellers").select("id,name").eq("active", true).order("name")).data ?? [] });
  const { data: existing } = useQuery({ queryKey: ["contact-prefill", customerId], enabled: !!customerId, queryFn: async () => {
    const { data, error } = await supabase.from("customers").select("id,name,phone,cpf,interest,seller_id").eq("id", customerId ?? "").single();
    if (error) throw error;
    const { data: leads } = await supabase.from("leads").select("origin").eq("customer_id", customerId ?? "").order("created_at", { ascending: false }).limit(1);
    return { ...data, origin: leads?.[0]?.origin ?? "whatsapp" };
  } });
  const [origin, setOrigin] = useState(kind === "prospeccao" ? "presencial" : "whatsapp");
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [cpf, setCpf] = useState(""); const [plan, setPlan] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [reaction, setReaction] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!existing) return; setName(existing.name); setPhone(existing.phone ?? ""); setCpf(existing.cpf ?? ""); setPlan(existing.interest ?? ""); setOrigin(existing.origin); setSeller(existing.seller_id ?? ""); }, [existing]);
  useEffect(() => { if (!reaction) return; const t = setTimeout(() => setReaction(null), 1200); return () => clearTimeout(t); }, [reaction]);
  const sellerId = me?.seller?.id ?? (seller || sellers?.[0]?.id);
  const referral = kind !== "prospeccao" && origin === "indicacao" && outcome === "venda_realizada";
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const tel = phone.replace(/\D/g, ""), doc = cpf.replace(/\D/g, "");
    if (name.trim().length < 2 || plan.trim().length < 2 || !/^\d{10,11}$/.test(tel) || !outcome) return toast.error("Confira nome, telefone, plano e resultado");
    if (!validCpf(doc)) return toast.error("Informe um CPF válido ou deixe o campo vazio");
    if (!sellerId) return toast.error("Aguarde o carregamento do vendedor");
    setBusy(true);
    try {
      const { data: before } = await supabase.rpc("seller_total_points", { _seller: sellerId });
      const { data, error } = await supabase.rpc("register_contact", { _seller: sellerId, _customer: customerId ?? "00000000-0000-0000-0000-000000000000", _kind: kind, _origin: origin, _name: name.trim(), _phone: tel, _cpf: doc, _plan: plan.trim(), _status: outcome });
      if (error) throw error;
      const result = data as { points: number; referral_bonus: number; customer_id: string };
      onDone();
      if (referral && result.referral_bonus > 0) celebrateReferral(result.referral_bonus);
      else { if (outcome === "venda_realizada") celebrate(); floatPoints(`+${result.points} PONTOS 🚀`); }
      if (levelFor(Number(before ?? 0)).level.name !== levelFor(Number(before ?? 0) + result.points).level.name) toast.success(`LEVEL UP! ${levelFor(Number(before ?? 0) + result.points).level.name}`);
      toast.success(referral && result.referral_bonus > 0 ? `Venda por indicação! +${result.referral_bonus} pts de bônus` : outcomes.find((o) => o.value === outcome)?.response ?? "Registro salvo");
      void qc.invalidateQueries();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar o registro"); }
    finally { setBusy(false); }
  }
  return <form onSubmit={save} className="space-y-4">
    <DialogHeader><DialogTitle>{kind === "prospeccao" ? "Registrar prospecção" : kind === "pos_venda" ? "Registrar pós-venda / follow-up" : "Registrar follow-up"}</DialogTitle><DialogDescription>Cliente e resultado do contato</DialogDescription></DialogHeader>
    {me?.isManager && !customerId && <Field label="Vendedor responsável" id="register-seller"><Select value={sellerId ?? ""} onValueChange={setSeller}><SelectTrigger id="register-seller"><SelectValue /></SelectTrigger><SelectContent>{sellers?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></Field>}
    <Field label="Origem do lead" id="register-origin"><Select value={origin} onValueChange={setOrigin}><SelectTrigger id="register-origin"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(ORIGINS).map(([k,v]) => <SelectItem key={k} value={k}>{v.emoji} {v.label}</SelectItem>)}</SelectContent></Select></Field>
    <Field label="Nome" id="register-name"><Input id="register-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required autoComplete="name" /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="Telefone" id="register-phone"><Input id="register-phone" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" maxLength={18} required /></Field><Field label="CPF" id="register-cpf"><Input id="register-cpf" value={cpf} onChange={(e) => setCpf(e.target.value)} inputMode="numeric" maxLength={14} /></Field></div>
    <Field label="Plano TIM" id="register-plan"><Input id="register-plan" value={plan} onChange={(e) => setPlan(e.target.value)} maxLength={120} required /></Field>
    <fieldset><legend className="mb-2 text-sm font-semibold">Resultado</legend><div className="grid grid-cols-2 gap-2">{outcomes.map((o) => <Button key={o.value} type="button" disabled={busy} variant="outline" aria-pressed={outcome === o.value} onClick={() => { setOutcome(o.value); setReaction(o.value); }} className={cn("min-h-16 h-auto gap-2 whitespace-normal text-left text-xs", outcome === o.value && o.tone)}><o.icon className="h-5 w-5 shrink-0" />{o.label}</Button>)}</div></fieldset>
    {reaction && <div role="status" key={reaction} className="animate-pop text-center font-display font-bold text-primary">{outcomes.find((o) => o.value === reaction)?.response}</div>}
    {referral && <div className="animate-pop rounded-lg bg-gold p-3 text-center font-bold text-foreground">🤝 Venda por indicação · bônus especial</div>}
    <Button type="submit" disabled={busy || !outcome || (!!customerId && !existing)} className="h-12 w-full font-bold">{busy ? "Salvando..." : "Salvar registro"}</Button>
  </form>;
}
export function SellerRegister() {
  const [kind, setKind] = useState<Kind | null>(null);
  return <><div className="grid grid-cols-2 gap-3"><Button onClick={() => setKind("prospeccao")} className="min-h-20 h-auto flex-col gap-1 whitespace-normal rounded-lg text-sm font-bold shadow-glow"><ShoppingBag className="h-5 w-5" />Registrar prospecção</Button><Button onClick={() => setKind("pos_venda")} variant="outline" className="min-h-20 h-auto flex-col gap-1 whitespace-normal rounded-lg text-sm font-bold"><HeartHandshake className="h-5 w-5" />Registrar pós-venda / follow-up</Button></div><Dialog open={kind !== null} onOpenChange={(o) => !o && setKind(null)}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">{kind && <ContactForm key={kind} kind={kind} onDone={() => setKind(null)} />}</DialogContent></Dialog></>;
}
