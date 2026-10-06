import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";
import { Avatar, Card, Empty, PageHeader } from "@/components/kit";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACTIVITY_TYPES } from "@/lib/constants";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Administração — TIM FORCE" }, { name: "description", content: "Loja, vendedores, pontuação e missões." }, { property: "og:title", content: "Administração — TIM FORCE" }, { property: "og:description", content: "Loja, vendedores, pontuação e missões." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminPage,
});

function AdminPage() {
  const { data: me } = useMe();
  if (me && !me.isManager) return <Empty>Área exclusiva do gerente.</Empty>;
  return (
    <div>
      <PageHeader title="⚙️ Administração" subtitle="Configure a loja e as regras do jogo" />
      <Tabs defaultValue="missoes">
        <TabsList className="mb-4 flex h-auto flex-wrap justify-start gap-1 rounded-xl p-1">
          {[["loja", "Loja"], ["vendedores", "Vendedores"], ["pontos", "Pontuação"], ["missoes", "Missões"]].map(([k, l]) => (
            <TabsTrigger key={k} value={k} className="rounded-lg font-bold">{l}</TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="loja"><StoreTab /></TabsContent>
        <TabsContent value="vendedores"><SellersTab /></TabsContent>
        <TabsContent value="pontos"><ScoringTab /></TabsContent>
        <TabsContent value="missoes"><MissionsTab /></TabsContent>
      </Tabs>
    </div>
  );
}

function StoreTab() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [f, setF] = useState({ name: "" });
  useEffect(() => { if (me?.store) setF({ name: me.store.name }); }, [me?.store]);
  async function save() {
    if (!me?.store?.id) return;
    const { error } = await supabase.from("stores").update({ name: f.name }).eq("id", me.store.id);
    if (error) return toast.error(error.message);
    toast.success("Loja atualizada"); qc.invalidateQueries();
  }
  return (
    <Card className="max-w-xl space-y-3">
      <div><Label>Nome da loja</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <Button onClick={save} className="rounded-xl font-bold">Salvar</Button>
    </Card>
  );
}

function SellersTab() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-sellers"], queryFn: async () => (await supabase.from("sellers").select("*").order("name")).data ?? [] });
  const [name, setName] = useState("");
  async function add() {
    if (!name) return;
    const { data: me } = await supabase.from("profiles").select("store_id").single();
    if (!me?.store_id) return toast.error("Loja indisponível");
    const { error } = await supabase.from("sellers").insert({ name, store_id: me.store_id });
    if (error) return toast.error(error.message);
    setName(""); toast.success("Vendedor cadastrado"); qc.invalidateQueries();
  }
  async function upd(id: string, patch: any) {
    const { error } = await supabase.from("sellers").update(patch).eq("id", id);
    if (error) toast.error(error.message); else qc.invalidateQueries();
  }
  return (
    <div className="space-y-3">
      <Card className="flex gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do novo vendedor" />
        <Button onClick={add} className="rounded-xl font-bold">Cadastrar</Button>
      </Card>
      <p className="text-xs text-muted-foreground">Novos usuários que criam conta entram como vendedores e são vinculados automaticamente a um cadastro de vendedor sem acesso.</p>
      {(data ?? []).map((s) => (
        <Card key={s.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
          <Avatar name={s.name} color={s.avatar_color} size={40} />
          <div className="min-w-0">
            <Link to="/vendedores/$id" params={{ id: s.id }} className="truncate font-bold hover:text-primary">{s.name}</Link>
            <p className="text-xs text-muted-foreground">{s.user_id ? "Com acesso ao app" : "Sem acesso (aguardando cadastro)"}</p>
          </div>
          <div className="flex items-center gap-2"><Switch checked={s.active} onCheckedChange={(v) => upd(s.id, { active: v })} /><span className="text-xs">Ativo</span></div>
        </Card>
      ))}
    </div>
  );
}

function ScoringTab() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["scoring"], queryFn: async () => (await supabase.from("scoring_rules").select("*").order("points")).data ?? [] });
  async function upd(id: string, v: string) { await supabase.from("scoring_rules").update({ points: Number(v) }).eq("id", id); toast.success("Pontuação salva"); qc.invalidateQueries(); }
  return (
    <div className="max-w-xl space-y-2">
      {(data ?? []).map((r) => (
        <Card key={r.id} className="grid grid-cols-[auto_minmax(0,1fr)_100px] items-center gap-3 p-3">
          <span className="text-xl">{ACTIVITY_TYPES[r.type]?.emoji}</span>
          <p className="font-bold">{r.label}</p>
          <Input defaultValue={String(r.points)} onBlur={(e) => upd(r.id, e.target.value)} className="h-9 text-right font-bold" />
        </Card>
      ))}
      <Card className="bg-gold p-3 text-sm font-bold">🏆 CICLO COMPLETO (prospecção + follow-up + venda + pós-venda no mesmo cliente): +100 pts de bônus</Card>
    </div>
  );
}

function MissionsTab() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-missions"], queryFn: async () => (await supabase.from("missions").select("*").order("points", { ascending: false })).data ?? [] });
  const [label, setLabel] = useState("");
  const [type, setType] = useState("prospeccao");
  const [frequency, setFrequency] = useState("daily");
  const [target, setTarget] = useState("1");
  const [points, setPoints] = useState("20");
  async function upd(id: string, patch: any) { const { error } = await supabase.from("missions").update(patch).eq("id", id); if (error) toast.error(error.message); else qc.invalidateQueries(); }
  async function add() {
    if (!label.trim() || Number(target) < 1 || Number(points) < 0) return toast.error("Informe missão, quantidade e pontos válidos");
    const { error } = await supabase.from("missions").insert({ label: label.trim(), type, frequency, target: Number(target), points: Number(points) });
    if (error) return toast.error(error.message);
    setLabel(""); toast.success("Missão criada"); qc.invalidateQueries();
  }
  return (
    <div className="max-w-2xl space-y-2">
      <Card className="space-y-2">
        <p className="font-bold">Criar missão</p>
        <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Descrição da missão" aria-label="Descrição da missão" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Select value={type} onValueChange={setType}><SelectTrigger aria-label="Atividade"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(ACTIVITY_TYPES).map(([key, value]) => <SelectItem key={key} value={key}>{value.emoji} {value.label}</SelectItem>)}</SelectContent></Select>
          <Select value={frequency} onValueChange={setFrequency}><SelectTrigger aria-label="Período"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="daily">Diária</SelectItem><SelectItem value="weekly">Semanal</SelectItem><SelectItem value="monthly">Mensal</SelectItem></SelectContent></Select>
          <Input type="number" min="1" value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Quantidade" />
          <Input type="number" min="0" value={points} onChange={(e) => setPoints(e.target.value)} aria-label="Pontos" />
        </div>
        <Button onClick={add}>Adicionar missão</Button>
      </Card>
      {(data ?? []).map((m) => (
        <Card key={m.id} className="grid grid-cols-2 items-center gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_110px_70px_70px_auto]">
          <Input defaultValue={m.label} onBlur={(e) => upd(m.id, { label: e.target.value })} className="h-9" />
          <Select value={m.frequency} onValueChange={(v) => upd(m.id, { frequency: v })}><SelectTrigger aria-label="Período da missão"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="daily">Diária</SelectItem><SelectItem value="weekly">Semanal</SelectItem><SelectItem value="monthly">Mensal</SelectItem></SelectContent></Select>
          <Input defaultValue={String(m.target)} onBlur={(e) => upd(m.id, { target: Number(e.target.value) })} className="h-9" title="Quantidade" />
          <Input defaultValue={String(m.points)} onBlur={(e) => upd(m.id, { points: Number(e.target.value) })} className="h-9" title="Pontos" />
          <Switch checked={m.active} onCheckedChange={(v) => upd(m.id, { active: v })} />
        </Card>
      ))}
      <p className="text-xs text-muted-foreground">Colunas: descrição · período · quantidade · pontos · ativa</p>
    </div>
  );
}
