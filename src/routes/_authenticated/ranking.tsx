import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMe, useRanking } from "@/lib/session";
import { Avatar, Card, LevelBadge, Medal, PageHeader } from "@/components/kit";
import { sinceFor } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/ranking")({
  head: () => ({ meta: [{ title: "Ranking da equipe — TIM FORCE" }, { name: "description", content: "Quem está na frente em pontos, prospecções e vendas." }, { property: "og:title", content: "Ranking da equipe — TIM FORCE" }, { property: "og:description", content: "Quem está na frente em pontos, prospecções e vendas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: RankingPage,
});

const PERIODS = { hoje: "Hoje", semana: "Semana", mes: "Mês" } as const;
const CRITERIA = { points: "Pontos", prospeccoes: "Prospecções", vendas: "Vendas", conversao: "Conversão", pos_vendas: "Pós-vendas" } as const;
type Crit = keyof typeof CRITERIA;

function RankingPage() {
  const { data: me } = useMe();
  const [period, setPeriod] = useState<keyof typeof PERIODS>("mes");
  const [crit, setCrit] = useState<Crit>("points");
  const { data } = useRanking(sinceFor(period), period);
  const val = (r: NonNullable<typeof data>[number]) => (crit === "conversao" ? (r.prospeccoes ? (r.vendas / r.prospeccoes) * 100 : 0) : r[crit]);
  const rows = [...(data ?? [])].sort((a, b) => val(b) - val(a));
  const fmt = (n: number) => (crit === "conversao" ? n.toFixed(1).replace(".", ",") + "%" : n.toLocaleString("pt-BR"));
  const podium = [rows[1], rows[0], rows[2]];

  return (
    <div>
      <PageHeader title="🏆 Ranking da equipe" subtitle="Quem está na sua frente?" />
      <div className="mb-3 inline-flex rounded-xl bg-muted p-1">
        {Object.entries(PERIODS).map(([k, l]) => (
          <button key={k} onClick={() => setPeriod(k as typeof period)} className={cn("rounded-lg px-4 py-1.5 text-sm font-bold transition-all", period === k ? "bg-card shadow-card" : "text-muted-foreground")}>{l}</button>
        ))}
      </div>
      <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4">
        {Object.entries(CRITERIA).map(([k, l]) => (
          <button key={k} onClick={() => setCrit(k as Crit)} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold", crit === k ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{l}</button>
        ))}
      </div>

      {rows.length >= 3 && (
        <div className="mb-6 grid grid-cols-3 items-end gap-2 sm:gap-4">
          {podium.map((r, i) => {
            const place = i === 1 ? 1 : i === 0 ? 2 : 3;
            const h = place === 1 ? "h-36" : place === 2 ? "h-28" : "h-20";
            return (
              <div key={r.seller_id + crit} className="flex animate-rise flex-col items-center" style={{ animationDelay: `${place * 120}ms` }}>
                {place === 1 && <span className="animate-crown text-3xl">👑</span>}
                <Avatar name={r.name} color={r.avatar_color} size={place === 1 ? 72 : 56} className={place === 1 ? "ring-4 ring-gold" : ""} />
                <p className="mt-2 max-w-full truncate text-center text-sm font-bold">{r.name.split(" ")[0]}</p>
                <p className="font-display text-lg font-extrabold text-primary">{fmt(val(r))}</p>
                <div className={cn("mt-2 grid w-full place-items-center rounded-t-2xl font-display text-3xl font-extrabold text-primary-foreground", h, place === 1 ? "bg-gold" : place === 2 ? "bg-silver" : "bg-bronze")}>{place}º</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="space-y-2">
        {rows.map((r, i) => (
          <Card key={r.seller_id} style={{ animationDelay: `${i * 50}ms` }}
            className={cn("grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 p-3 transition-all", i === 0 && "border-gold bg-gradient-to-r from-gold/15 to-card", r.seller_id === me?.seller?.id && "ring-2 ring-primary")}>
            <Medal pos={i + 1} />
            <Avatar name={r.name} color={r.avatar_color} size={40} />
            <div className="min-w-0">
              <p className="truncate font-bold">{r.name}{r.seller_id === me?.seller?.id && <span className="ml-1 text-xs text-primary">(você)</span>}</p>
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <LevelBadge points={r.points} /> {r.prospeccoes} prosp. · {r.vendas} vendas · {r.pos_vendas} pós
              </div>
            </div>
            <p className="font-display text-xl font-extrabold">{fmt(val(r))}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
