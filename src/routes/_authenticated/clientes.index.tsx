import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, Card, Empty, PageHeader } from "@/components/kit";
import { Input } from "@/components/ui/input";
import { useActions } from "@/components/actions";
import { INTERESTS, LEAD_STATUS, fmtDate, leadStatusLabel } from "@/lib/constants";
import { useMe } from "@/lib/session";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/clientes/")({
  head: () => ({ meta: [{ title: "Clientes — TIM FORCE" }, { name: "description", content: "CRM simplificado com histórico de cada cliente." }, { property: "og:title", content: "Clientes — TIM FORCE" }, { property: "og:description", content: "CRM simplificado com histórico de cada cliente." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ClientesPage,
});

function ClientesPage() {
  const { data: me } = useMe();
  const { open } = useActions();
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => (await supabase.from("customers").select("id, name, phone, city, interest, status, last_contact, next_contact, sellers(name, avatar_color)").order("last_contact", { ascending: false, nullsFirst: false }).limit(500)).data ?? [],
  });
  const list = (data ?? []).filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) || (c.phone ?? "").includes(q));
  return (
    <div>
      <PageHeader title="Clientes" subtitle={`${data?.length ?? 0} clientes na carteira`}
        action={<button onClick={() => open("lead")} className="flex items-center gap-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-glow"><Plus className="h-4 w-4" /> Cliente</button>} />
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome ou telefone" className="h-11 rounded-xl pl-9" />
      </div>
      {isLoading ? <div className="h-40 animate-pulse rounded-2xl bg-muted" /> : list.length === 0 ? <Empty>Nenhum cliente encontrado.</Empty> : (
        <div className="grid gap-2 md:grid-cols-2">
          {list.map((c) => (
            <Link key={c.id} to="/clientes/$id" params={{ id: c.id }}>
              <Card className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3 transition-transform hover:-translate-y-0.5">
                <Avatar name={c.name} color={c.sellers?.avatar_color} size={42} />
                <div className="min-w-0">
                  <p className="truncate font-bold">{c.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{INTERESTS[c.interest ?? ""] ?? c.interest ?? "—"} · {c.city ?? "—"} · últ. {fmtDate(c.last_contact)}</p>
                  {me?.isManager && <p className="text-[11px] font-semibold text-primary">{c.sellers?.name}</p>}
                </div>
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", LEAD_STATUS[c.status]?.tone)}>{leadStatusLabel(c.status)}</span>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
