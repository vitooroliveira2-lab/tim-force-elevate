import { useQuery } from "@tanstack/react-query";
import { Bar as RBar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useRanking, useTotalPoints } from "@/lib/session";
import { ACTIVITY_TYPES, activityPct, brl, fmtDate, levelFor, sinceFor, statusFor } from "@/lib/constants";
import { AnimatedNumber, Avatar, Bar, Card, LevelBadge, StatCard } from "@/components/kit";

export function SellerPerformance({ sellerId }: { sellerId: string }) {
  const { data: ranking } = useRanking(sinceFor("mes"));
  const r = ranking?.find((x) => x.seller_id === sellerId);
  const pos = ranking ? ranking.findIndex((x) => x.seller_id === sellerId) + 1 : 0;
  const { data: total = 0 } = useTotalPoints(sellerId);
  const { data: acts } = useQuery({
    queryKey: ["seller-acts", sellerId],
    queryFn: async () => (await supabase.from("activities").select("id, type, created_at, points, customers(name)").eq("seller_id", sellerId).gte("created_at", new Date(Date.now() - 14 * 864e5).toISOString()).order("created_at", { ascending: false }).limit(1000)).data ?? [],
  });
  const days: { d: string; prospeccoes: number; outras: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const dt = new Date(Date.now() - i * 864e5);
    const key = dt.toDateString();
    const list = (acts ?? []).filter((a) => new Date(a.created_at).toDateString() === key);
    days.push({ d: dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), prospeccoes: list.filter((a) => a.type === "prospeccao").length, outras: list.filter((a) => a.type !== "prospeccao").length });
  }
  if (!r) return <div className="h-64 animate-pulse rounded-3xl bg-muted" />;
  const goalPct = (r.revenue / r.monthly_goal) * 100;
  const gap = r.daily_prospect_goal - r.today_prospeccoes;
  const st = statusFor(activityPct(r));
  const conv = r.prospeccoes ? (r.vendas / r.prospeccoes) * 100 : 0;
  const lvl = levelFor(total);

  return (
    <div className="space-y-4">
      <Card className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 bg-hero text-primary-foreground">
        <Avatar name={r.name} color={r.avatar_color} size={64} />
        <div className="min-w-0">
          <p className="truncate font-display text-2xl font-extrabold">{r.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm"><LevelBadge points={total} light /> <span>{pos}º no ranking</span> <span>{st.emoji} {st.label}</span></div>
          <Bar value={lvl.pct} tone="gold" className="mt-2" height="h-1.5" />
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Pontos (total)" value={total} />
        <StatCard label="Prospecções (30d)" value={r.prospeccoes} />
        <StatCard label="Vendas (30d)" value={r.vendas} hint={`Conversão ${conv.toFixed(1).replace(".", ",")}%`} />
        <StatCard label="Pós-vendas (30d)" value={r.pos_vendas} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <p className="text-xs font-extrabold tracking-widest text-muted-foreground">ATIVIDADE MÍNIMA DIÁRIA</p>
          <div className="mt-3 grid grid-cols-3 text-center">
            <div><p className="font-display text-3xl font-extrabold">{r.daily_prospect_goal}</p><p className="text-xs text-muted-foreground">Meta</p></div>
            <div><p className="font-display text-3xl font-extrabold text-primary"><AnimatedNumber value={r.today_prospeccoes} /></p><p className="text-xs text-muted-foreground">Realizado</p></div>
            <div><p className={`font-display text-3xl font-extrabold ${gap > 0 ? "text-destructive" : "text-success"}`}>{gap > 0 ? `-${gap}` : "✓"}</p><p className="text-xs text-muted-foreground">Gap</p></div>
          </div>
          <Bar value={(r.today_prospeccoes / r.daily_prospect_goal) * 100} className="mt-3" tone={gap > 0 ? "primary" : "success"} />
          <p className="mt-2 text-sm font-semibold">{gap > 0 ? `Faltam ${gap} prospecções para atingir a atividade mínima.` : "Atividade mínima atingida hoje! 🎉"}</p>
        </Card>
        <Card>
          <p className="text-xs font-extrabold tracking-widest text-muted-foreground">META DO MÊS</p>
          <p className="mt-2 font-display text-3xl font-extrabold">{Math.round(goalPct)}%</p>
          <Bar value={goalPct} className="mt-2" height="h-3" />
          <p className="mt-2 text-sm text-muted-foreground">{brl(r.revenue)} de {brl(r.monthly_goal)}</p>
        </Card>
      </div>
      <Card>
        <h3 className="mb-3 font-display font-bold">Últimos 14 dias</h3>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={days}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="d" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} width={28} />
              <Tooltip />
              <RBar dataKey="prospeccoes" name="Prospecções" stackId="a" fill="var(--primary)" radius={[0, 0, 0, 0]} />
              <RBar dataKey="outras" name="Outras atividades" stackId="a" fill="var(--primary-glow)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card>
        <h3 className="mb-3 font-display font-bold">Atividades recentes</h3>
        <ul className="divide-y">
          {(acts ?? []).slice(0, 12).map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2 text-sm">
              <span>{ACTIVITY_TYPES[a.type]?.emoji}</span>
              <span className="flex-1 truncate"><b>{ACTIVITY_TYPES[a.type]?.label}</b> {a.customers?.name ? `· ${a.customers.name}` : ""}</span>
              <span className="text-xs text-muted-foreground">{fmtDate(a.created_at, true)}</span>
              {!!a.points && <span className="text-xs font-bold text-primary">+{a.points}</span>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
