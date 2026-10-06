import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { SellerPerformance } from "@/components/seller-performance";

export const Route = createFileRoute("/_authenticated/vendedores/$id")({
  head: () => ({ meta: [{ title: "Perfil do vendedor — TIM FORCE" }, { name: "description", content: "Produtividade completa do vendedor." }, { property: "og:title", content: "Perfil do vendedor — TIM FORCE" }, { property: "og:description", content: "Produtividade completa do vendedor." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => {
    const { id } = Route.useParams();
    return (
      <div>
        <Link to="/performance" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Central de performance</Link>
        <SellerPerformance sellerId={id} />
      </div>
    );
  },
});
