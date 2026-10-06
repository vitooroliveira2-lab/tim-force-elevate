import { createFileRoute } from "@tanstack/react-router";
import { usePendingAfterSales } from "@/lib/queries";
import { useActions } from "@/components/actions";
import { Card, Empty, PageHeader } from "@/components/kit";
import { useMe } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/pos-venda")({
  head: () => ({ meta: [{ title: "Pós-venda — TIM FORCE" }, { name: "description", content: "Clientes que precisam de contato pós-venda hoje." }, { property: "og:title", content: "Pós-venda — TIM FORCE" }, { property: "og:description", content: "Clientes que precisam de contato pós-venda hoje." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: PosVendaPage,
});

function PosVendaPage() {
  const { data: me } = useMe();
  const { data, isLoading } = usePendingAfterSales();
  const { open } = useActions();
  const eod = new Date(); eod.setHours(23, 59, 59);
  const today = (data ?? []).filter((a) => new Date(a.due_at) <= eod);
  const upcoming = (data ?? []).filter((a) => new Date(a.due_at) > eod);

  const Item = ({ a }: { a: NonNullable<typeof data>[number] }) => {
    const days = a.sales?.sold_at ? Math.floor((Date.now() - new Date(a.sales.sold_at).getTime()) / 864e5) : null;
    const late = new Date(a.due_at) < new Date(new Date().toDateString());
    return (
      <Card className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3.5">
        <div className="min-w-0">
          <p className="truncate font-bold">{a.customers?.name}</p>
          <p className="truncate text-xs text-muted-foreground">Comprou {a.sales?.product ?? "—"} · venda há {days ?? "?"} dias{me?.isManager ? ` · ${a.sellers?.name}` : ""}</p>
          {late && <p className="text-[11px] font-bold text-destructive">Atrasado</p>}
        </div>
        <button onClick={() => open("aftersale", { customerId: a.customer_id ?? undefined, afterSaleId: a.id })} className="rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground shadow-glow">🔵 Fazer pós-venda</button>
      </Card>
    );
  };

  return (
    <div>
      <PageHeader title="💙 Pós-venda" subtitle="Cuidar → Fidelizar" />
      {isLoading ? <div className="h-40 animate-pulse rounded-2xl bg-muted" /> : (
        <div className="space-y-6">
          <section>
            <h2 className="mb-2 font-display text-lg font-bold">HOJE <span className="text-muted-foreground">({today.length})</span></h2>
            {today.length === 0 ? <Empty>Nenhum pós-venda para hoje. 🎉</Empty> : <div className="grid gap-2 md:grid-cols-2">{today.map((a) => <Item key={a.id} a={a} />)}</div>}
          </section>
          <section>
            <h2 className="mb-2 font-display text-lg font-bold">Próximos dias <span className="text-muted-foreground">({upcoming.length})</span></h2>
            <div className="grid gap-2 md:grid-cols-2">{upcoming.slice(0, 30).map((a) => <Item key={a.id} a={a} />)}</div>
          </section>
        </div>
      )}
    </div>
  );
}
