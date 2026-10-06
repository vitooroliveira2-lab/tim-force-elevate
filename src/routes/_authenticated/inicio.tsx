import { createFileRoute } from "@tanstack/react-router";
import { useMe } from "@/lib/session";
import { SellerHome } from "@/components/seller-home";
import { ManagerHome } from "@/components/manager-home";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({ meta: [{ title: "Início — TIM FORCE" }, { name: "description", content: "Seu painel de missões, atividades e ranking." }, { property: "og:title", content: "Início — TIM FORCE" }, { property: "og:description", content: "Acompanhe missões, atividades e ranking no TIM FORCE." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => {
    const { data: me, isLoading } = useMe();
    if (isLoading || !me) return <div className="h-64 animate-pulse rounded-3xl bg-muted" />;
    return me.isManager ? <ManagerHome /> : <SellerHome />;
  },
});
