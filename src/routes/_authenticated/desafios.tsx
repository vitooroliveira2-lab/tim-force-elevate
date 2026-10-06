import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useChallengeProgress, useChallenges } from "@/lib/queries";
import { useMe } from "@/lib/session";
import { Avatar, Bar, Card, Empty, Medal, PageHeader } from "@/components/kit";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACTIVITY_TYPES, fmtDate } from "@/lib/constants";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/desafios")({
  head: () => ({ meta: [{ title: "Desafios — TIM FORCE" }, { name: "description", content: "Desafios da equipe com prêmios em pontos." }, { property: "og:title", content: "Desafios — TIM FORCE" }, { property: "og:description", content: "Desafios da equipe com prêmios em pontos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: DesafiosPage,
});

function DesafiosPage() {
  const { data: me } = useMe();
  const { data: list } = useChallenges();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <PageHeader title="🔥 Desafios" subtitle="Competição que gera resultado"
        action={me?.isManager && <Button onClick={() => setOpen(true)} className="rounded-xl font-bold shadow-glow">CRIAR DESAFIO</Button>} />
      {(list ?? []).length === 0 ? <Empty>Nenhum desafio ativo.</Empty> : (
        <div className="grid gap-4 lg:grid-cols-2">{list!.map((c) => <ChallengeCard key={c.id} c={c} mySeller={me?.seller?.id} />)}</div>
      )}
      <CreateDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

function ChallengeCard({ c, mySeller }: { c: { id: string; name: string; description: string | null; start_date: string; end_date: string; reward_points: number; metric: string; target: number }; mySeller?: string }) {
  const { data } = useChallengeProgress(c.id);
  const top = Math.max(1, ...(data ?? []).map((d) => d.progress), c.target);
  const ended = new Date(c.end_date) < new Date(new Date().toDateString());
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-extrabold tracking-widest text-tim-red">{ended ? "ENCERRADO" : "EM ANDAMENTO"} · {fmtDate(c.start_date)} – {fmtDate(c.end_date)}</p>
          <h2 className="font-display text-xl font-extrabold">{c.name}</h2>
          <p className="text-sm text-muted-foreground">“{c.description}”</p>
        </div>
        <span className="shrink-0 rounded-xl bg-gold px-3 py-1.5 text-center text-xs font-extrabold">PRÊMIO<br />+{c.reward_points}</span>
      </div>
      <p className="mt-2 text-xs font-semibold text-muted-foreground">Objetivo: {ACTIVITY_TYPES[c.metric]?.label ?? c.metric}{c.target ? ` · quantidade ${c.target}` : ""}</p>
      <ul className="mt-4 space-y-3">
        {(data ?? []).map((d, i) => (
          <li key={d.seller_id} className={d.seller_id === mySeller ? "rounded-xl bg-accent p-2" : "p-2"}>
            <div className="mb-1 grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-2">
              <Medal pos={i + 1} />
              <Avatar name={d.name} color={d.avatar_color} size={28} />
              <span className="truncate text-sm font-bold">{d.name.split(" ")[0]}</span>
              <span className="font-display font-extrabold">{d.progress}</span>
            </div>
            <Bar value={(d.progress / top) * 100} tone={i === 0 ? "gold" : "primary"} height="h-2" />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function CreateDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({ name: "", description: "", start_date: today, end_date: today, metric: "prospeccao", target: "50", reward_points: "500" });
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  async function save() {
    if (!f.name) return toast.error("Dê um nome ao desafio");
    const { data, error } = await supabase.from("challenges").insert({ ...f, target: Number(f.target), reward_points: Number(f.reward_points) }).select("id").single();
    if (error) return toast.error(error.message);
    const { data: sellers } = await supabase.from("sellers").select("id").eq("active", true);
    if (sellers?.length) await supabase.from("challenge_participants").insert(sellers.map((s) => ({ challenge_id: data.id, seller_id: s.id })));
    await supabase.from("notifications").insert((sellers ?? []).map((s) => ({ seller_id: s.id, audience: "seller", icon: "flame", title: `Novo desafio: ${f.name}! Prêmio +${f.reward_points} pts` })));
    toast.success("Desafio criado! 🔥");
    qc.invalidateQueries();
    onOpenChange(false);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl">
        <DialogHeader><DialogTitle className="font-display">Criar desafio</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Nome</Label><Input value={f.name} onChange={(e) => set("name")(e.target.value)} placeholder="🔥 Desafio da Semana" /></div>
          <div><Label>Descrição</Label><Textarea value={f.description} onChange={(e) => set("description")(e.target.value)} rows={2} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Data inicial</Label><Input type="date" value={f.start_date} onChange={(e) => set("start_date")(e.target.value)} /></div>
            <div><Label>Data final</Label><Input type="date" value={f.end_date} onChange={(e) => set("end_date")(e.target.value)} /></div>
          </div>
          <div><Label>Objetivo</Label>
            <Select value={f.metric} onValueChange={set("metric")}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(ACTIVITY_TYPES).map(([k, v]) => <SelectItem key={k} value={k}>{v.emoji} {v.label}</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Quantidade</Label><Input value={f.target} onChange={(e) => set("target")(e.target.value)} inputMode="numeric" /></div>
            <div><Label>Pontuação</Label><Input value={f.reward_points} onChange={(e) => set("reward_points")(e.target.value)} inputMode="numeric" /></div>
          </div>
          <p className="text-xs text-muted-foreground">Equipe participante: todos os vendedores ativos da loja.</p>
          <Button onClick={save} className="h-11 w-full rounded-xl font-bold">Criar desafio</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
