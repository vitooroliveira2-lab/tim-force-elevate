import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useMe, useRanking, useTotalPoints } from "@/lib/session";
import { useChallengeProgress, useChallenges, usePendingAfterSales, usePendingFollowUps, useStreak, useTodayCounts } from "@/lib/queries";
import { AnimatedNumber, Avatar, Bar, Card, LevelBadge } from "@/components/kit";
import { Missions } from "@/components/missions";
import { useActions } from "@/components/actions";
import { brl, levelFor, sinceFor } from "@/lib/constants";
import { celebrate } from "@/lib/fx";

export function SellerHome() {
  const { data: me } = useMe();
  const sid = me?.seller?.id;
  const { data: ranking } = useRanking(sinceFor("mes"));
  const { data: total = 0 } = useTotalPoints(sid);
  const { data: streak = 0 } = useStreak(sid);
  const { data: counts } = useTodayCounts(sid);
  const { data: challenges } = useChallenges();
  const current = challenges?.find((c) => new Date(c.end_date) >= new Date(new Date().toDateString()));
  const { data: cprog } = useChallengeProgress(current?.id);
  const { data: fus } = usePendingFollowUps();
  const { data: afters } = usePendingAfterSales();
  const { open } = useActions();

  const me_r = ranking?.find((r) => r.seller_id === sid);
  const pos = ranking ? ranking.findIndex((r) => r.seller_id === sid) + 1 : 0;
  const ahead = pos > 1 ? ranking![pos - 2] : null;
  const goal = me?.seller?.monthly_goal ?? 25000;
  const done = me_r?.revenue ?? 0;
  const pct = Math.min(100, (done / goal) * 100);
  const lvl = levelFor(total);
  const dailyProspect = me?.seller?.daily_prospect_goal ?? 20;
  const todayP = counts?.prospeccao ?? 0;
  const now = new Date();
  const endOfDay = new Date(); endOfDay.setHours(23, 59, 59);
  const fuToday = (fus ?? []).filter((f) => new Date(f.due_at) <= endOfDay).length;
  const posToday = (afters ?? []).filter((a) => new Date(a.due_at) <= endOfDay).length;
  const cPos = cprog ? cprog.findIndex((c) => c.seller_id === sid) + 1 : 0;

  const fired = useRef(false);
  useEffect(() => {
    if (fired.current || pct < 100) return;
    fired.current = true;
    const k = "goal-hit-" + now.getMonth();
    if (!localStorage.getItem(k)) { localStorage.setItem(k, "1"); celebrate(); }
  }, [pct]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-hero p-5 text-primary-foreground shadow-glow animate-rise sm:p-7">
        <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-primary-glow/40 blur-3xl" />
        <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-primary-foreground/70">Olá,</p>
            <h1 className="truncate font-display text-3xl font-extrabold">{me?.seller?.name.split(" ")[0]}! 👋</h1>
          </div>
          <Avatar name={me?.name ?? ""} color={me?.seller?.avatar_color} size={52} />
        </div>
        <div className="relative mt-4 grid grid-cols-3 gap-2">
          {[
            { k: "🔥", v: <><AnimatedNumber value={streak} /> dias</>, l: "Sequência" },
            { k: "🏆", v: <>{pos || "–"}º</>, l: "Ranking" },
            { k: "⭐", v: <><AnimatedNumber value={total} /> XP</>, l: "Pontos" },
          ].map((s) => (
            <div key={s.l} className="rounded-2xl bg-primary-foreground/10 p-3 backdrop-blur">
              <p className="font-display text-lg font-extrabold sm:text-xl">{s.k} {s.v}</p>
              <p className="text-[11px] font-semibold text-primary-foreground/70">{s.l}</p>
            </div>
          ))}
        </div>
        <div className="relative mt-5">
          <div className="mb-2 flex items-end justify-between">
            <p className="text-xs font-bold tracking-widest text-primary-foreground/70">META DO MÊS</p>
            <p className="font-display text-3xl font-extrabold"><AnimatedNumber value={Math.round(pct)} />%</p>
          </div>
          <Bar value={pct} tone="light" height="h-4" />
          <p className="mt-2 text-sm font-semibold">
            <AnimatedNumber value={done} format={brl} /> <span className="text-primary-foreground/60">/ {brl(goal)}</span>
          </p>
          <p className="text-xs text-primary-foreground/70">Faltam {brl(Math.max(0, goal - done))} para bater a meta.</p>
        </div>
        <div className="relative mt-4 rounded-2xl bg-primary-foreground/10 p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
            <LevelBadge points={total} light />
            <span className="text-primary-foreground/70">{lvl.next ? `${lvl.toNext} XP para ${lvl.next.emoji} ${lvl.next.name}` : "Nível máximo!"}</span>
          </div>
          <Bar value={lvl.pct} tone="gold" height="h-2" />
        </div>
      </section>

      {/* Quick actions */}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { k: "lead" as const, l: "+ Nova prospecção", e: "🎯" },
          { k: "followup" as const, l: "+ Follow-up", e: "🔁" },
          { k: "aftersale" as const, l: "+ Pós-venda", e: "💙" },
          { k: "sale" as const, l: "+ Venda", e: "💰" },
        ].map((a, i) => (
          <button key={a.k} onClick={() => open(a.k)} style={{ animationDelay: `${i * 60}ms` }}
            className="animate-pop flex items-center gap-2 rounded-2xl border bg-card p-3 text-left text-sm font-bold shadow-card transition-transform hover:border-primary active:scale-95">
            <span className="text-xl">{a.e}</span>{a.l}
          </button>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Missions sellerId={sid} />
        <div className="space-y-4">
          {/* Answers */}
          <Card>
            <h2 className="mb-3 font-display text-lg font-bold">⚡ Seu dia em números</h2>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Link to="/prospeccao" className="rounded-xl bg-muted p-3 hover:bg-accent">
                <p className="font-display text-2xl font-extrabold">{Math.max(0, dailyProspect - todayP)}</p>
                <p className="text-xs font-semibold text-muted-foreground">prospecções faltam hoje</p>
              </Link>
              <Link to="/prospeccao" className="rounded-xl bg-muted p-3 hover:bg-accent">
                <p className="font-display text-2xl font-extrabold">{fuToday}</p>
                <p className="text-xs font-semibold text-muted-foreground">follow-ups para hoje</p>
              </Link>
              <Link to="/pos-venda" className="rounded-xl bg-muted p-3 hover:bg-accent">
                <p className="font-display text-2xl font-extrabold">{posToday}</p>
                <p className="text-xs font-semibold text-muted-foreground">pós-vendas pendentes</p>
              </Link>
              <Link to="/ranking" className="rounded-xl bg-muted p-3 hover:bg-accent">
                <p className="font-display text-2xl font-extrabold">{ahead ? ahead.points - (me_r?.points ?? 0) : 0}</p>
                <p className="text-xs font-semibold text-muted-foreground">{ahead ? `pts para passar ${ahead.name.split(" ")[0]}` : "Você lidera! 👑"}</p>
              </Link>
            </div>
          </Card>
          {current && (
            <Link to="/desafios" className="block">
              <Card className="border-tim-red/30 bg-gradient-to-br from-card to-accent transition-transform hover:-translate-y-0.5">
                <p className="text-xs font-extrabold tracking-widest text-tim-red">🔥 DESAFIO ATUAL</p>
                <p className="mt-1 font-display text-lg font-bold">{current.name}</p>
                <p className="text-sm text-muted-foreground">{current.description}</p>
                <p className="mt-2 text-sm font-bold">Você está em {cPos || "–"}º lugar · prêmio +{current.reward_points} pts</p>
              </Card>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
