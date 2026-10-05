import { createFileRoute, Link } from "@tanstack/react-router";
import { Target, Trophy, HeartHandshake, Gauge } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TIM FORCE — Prospecção que vira resultado" },
      { name: "description", content: "Plataforma gamificada de prospecção, vendas e pós-venda para equipes comerciais de lojas TIM." },
      { property: "og:title", content: "TIM FORCE — Prospecção que vira resultado" },
      { property: "og:description", content: "Prospecção, metas, ranking e missões diárias para a força de vendas TIM." },
    ],
  }),
  component: Landing,
});

const STEPS = ["PROSPECTAR", "CONECTAR", "VENDER", "CUIDAR", "FIDELIZAR"];
const FEATURES = [
  { icon: Target, title: "Prospecção rápida", text: "Registre uma abordagem em 3 toques e ganhe pontos na hora." },
  { icon: Trophy, title: "Ranking & desafios", text: "Competição saudável com níveis, missões e prêmios." },
  { icon: HeartHandshake, title: "Pós-venda automático", text: "Saiba quem precisa de contato hoje e gere novas oportunidades." },
  { icon: Gauge, title: "Central de performance", text: "O gerente vê quem está abaixo da atividade mínima em segundos." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <section className="relative overflow-hidden bg-hero text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6 pb-24 pt-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-card px-3 py-2"><img src="/tim-logo.png" alt="TIM" className="h-6" /></div>
              <span className="font-display text-2xl font-extrabold">FORCE</span>
            </div>
            <Link to="/auth" className="rounded-full bg-primary-foreground/15 px-5 py-2 text-sm font-bold backdrop-blur hover:bg-primary-foreground/25">Entrar</Link>
          </div>
          <div className="mt-20 max-w-3xl animate-rise">
            <p className="text-xs font-bold tracking-[0.3em] text-primary-foreground/70">FORÇA DE VENDAS GAMIFICADA</p>
            <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1.05] sm:text-7xl">Prospecção que vira resultado.</h1>
            <p className="mt-6 max-w-xl text-lg text-primary-foreground/80">Metas, missões, ranking e pós-venda em um só app — feito para a rotina da loja e da rua.</p>
            <Link to="/auth" className="mt-10 inline-flex h-14 items-center rounded-2xl bg-card px-8 font-display text-lg font-bold text-primary shadow-glow transition-transform hover:scale-[1.02]">
              Começar agora →
            </Link>
          </div>
          <div className="mt-16 flex flex-wrap gap-2">
            {STEPS.map((s, i) => (
              <span key={s} className="animate-pop rounded-full border border-primary-foreground/25 px-4 py-1.5 text-xs font-extrabold tracking-widest" style={{ animationDelay: `${300 + i * 90}ms` }}>
                {s} {i < STEPS.length - 1 && "→"}
              </span>
            ))}
          </div>
        </div>
        <div className="absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-primary-glow/30 blur-3xl" />
      </section>
      <section className="mx-auto -mt-12 grid max-w-6xl gap-4 px-6 pb-20 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f, i) => (
          <div key={f.title} className="animate-rise rounded-2xl border bg-card p-6 shadow-card" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground"><f.icon className="h-5 w-5" /></div>
            <h3 className="mt-4 font-display text-lg font-bold">{f.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
