import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TIM FORCE — Escolha seu vendedor" },
      { name: "description", content: "Acesse sua conta TIM FORCE para registrar suas atividades comerciais." },
      { property: "og:title", content: "TIM FORCE — Escolha seu vendedor" },
      { property: "og:description", content: "Entre no TIM FORCE e acompanhe suas missões." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => { throw redirect({ to: "/auth" }); },
  component: () => null,
});
