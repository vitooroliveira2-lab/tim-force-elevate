import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar as RBar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe, useRanking } from "@/lib/session";
import { Card, Empty, PageHeader, StatCard } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LEAD_STATUS, ORIGINS, brl, sinceFor } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/relatorios")({
  head: () => ({ meta: [{ title: "Relatórios — TIM FORCE" }, { name: "description", content: "Produtividade, conversão, follow-up, pós-venda e vendas." }, { property: "og:title", content: "Relatórios — TIM FORCE" }, { property: "og:description", content: "Produtividade, conversão, follow-up, pós-venda e vendas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: RelatoriosPage,
});

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--primary-deep)"];
const CATS: Record<string, string> = { aparelho: "Aparelho", controle: "Controle", pos_pago: "Pós-pago", acessorios: "Acessórios", seguro: "Seguro", upgrade: "Upgrade", internet: "Internet" };

function RelatoriosPage() {
  const { data: me } = useMe();
  const [period, setPeriod] = useState<"hoje" | "semana" | "mes">("mes");
  const [seller, setSeller] = useState("todos");
  const [origin, setOrigin] = useState("todos");
  const [product, setProduct] = useState("todos");
  const [status, setStatus] = useState("todos");
  const since = sinceFor(period);
  const { data: ranking } = useRanking(since, period);
  const { data } = useQuery({
    queryKey: ["report", period, seller, origin, product, status],
    queryFn: async () => {
      let sq = supabase.from("sales").select("amount, category, from_prospection, seller_id").gte("sold_at", since);
      let lq = supabase.from("leads").select("status, origin, value, seller_id").gte("created_at", new Date(Date.now() - 60 * 864e5).toISOString());
      let fq = supabase.from("follow_ups").select("done, seller_id");
      let aq = supabase.from("after_sales").select("done_at, seller_id").gte("due_at", since);
      if (seller !== "todos") { sq = sq.eq("seller_id", seller); lq = lq.eq("seller_id", seller); fq = fq.eq("seller_id", seller); aq = aq.eq("seller_id", seller); }
      if (product !== "todos") sq = sq.eq("category", product);
      if (origin !== "todos") lq = lq.eq("origin", origin);
      if (status !== "todos") lq = lq.eq("status", status);
      const [s, l, f, a] = await Promise.all([sq, lq, fq, aq]);
      return { sales: s.data ?? [], leads: l.data ?? [], fus: f.data ?? [], afters: a.data ?? [] };
    },
  });

  if (me && !me.isManager) return <Empty>Relatórios disponíveis apenas para gestores.</Empty>;

  const rows = (ranking ?? []).filter((r) => seller === "todos" || r.seller_id === seller);
  const prod = rows.map((r) => ({ name: r.name.split(" ")[0], Prospecções: r.prospeccoes, Vendas: r.vendas, "Pós-vendas": r.pos_vendas, Pontos: r.points, Conversão: r.prospeccoes ? +((r.vendas / r.prospeccoes) * 100).toFixed(1) : 0 }));
  const sales = data?.sales ?? [];
  const fromP = sales.filter((s) => s.from_prospection).reduce((a, s) => a + Number(s.amount), 0);
  const total = sales.reduce((a, s) => a + Number(s.amount), 0);
  const byCat = Object.entries(CATS).map(([k, l]) => ({ name: l, value: sales.filter((s) => s.category === k).reduce((a, s) => a + Number(s.amount), 0) })).filter((x) => x.value > 0);
  const byOrigin = Object.entries(ORIGINS).map(([k, v]) => ({ name: v.label, value: (data?.leads ?? []).filter((l) => l.origin === k).length })).filter((x) => x.value > 0);
  const fuDone = (data?.fus ?? []).filter((f) => f.done).length;
  const fuPend = (data?.fus ?? []).length - fuDone;
  const asDone = (data?.afters ?? []).filter((a) => a.done_at).length;
  const totalP = rows.reduce((a, r) => a + r.prospeccoes, 0);
  const totalV = rows.reduce((a, r) => a + r.vendas, 0);

  function tableRows() {
    return rows.map((r) => [r.name, r.points, r.prospeccoes, r.followups, r.vendas, r.prospeccoes ? ((r.vendas / r.prospeccoes) * 100).toFixed(1) + "%" : "0%", r.pos_vendas, brl(r.revenue)]);
  }
  const HEAD = ["Vendedor", "Pontos", "Prospecções", "Follow-ups", "Vendas", "Conversão", "Pós-vendas", "Faturamento 30d"];

  async function exportPdf() {
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text("TIM FORCE — Relatório de performance", 14, 18);
    doc.setFontSize(10); doc.text(`Período: ${period} · Gerado em ${new Date().toLocaleString("pt-BR")}`, 14, 26);
    doc.text(`Vendas da prospecção: ${brl(fromP)} · Total: ${brl(total)} · Follow-ups realizados/pendentes: ${fuDone}/${fuPend} · Pós-vendas: ${asDone}`, 14, 32);
    autoTable(doc, { startY: 38, head: [HEAD], body: tableRows(), headStyles: { fillColor: [0, 51, 160] } });
    doc.save("tim-force-relatorio.pdf");
  }
  async function exportXlsx() {
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.aoa_to_sheet([HEAD, ...tableRows()]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Performance");
    XLSX.writeFile(wb, "tim-force-relatorio.xlsx");
  }

  return (
    <div>
      <PageHeader title="📊 Relatórios" subtitle="Dados para decisões rápidas"
        action={<div className="flex gap-2"><Button variant="outline" onClick={exportPdf} className="rounded-xl font-bold"><FileDown className="h-4 w-4" /><span className="hidden sm:inline">PDF</span></Button><Button variant="outline" onClick={exportXlsx} className="rounded-xl font-bold"><FileSpreadsheet className="h-4 w-4" /><span className="hidden sm:inline">Excel</span></Button></div>} />
      <Card className="mb-4 grid grid-cols-2 gap-2 p-3 md:grid-cols-5">
        <Filter v={period} set={(v) => setPeriod(v as typeof period)} opts={{ hoje: "Hoje", semana: "Semana", mes: "Mês" }} />
        <Filter v={seller} set={setSeller} opts={{ todos: "Todos vendedores", ...Object.fromEntries((ranking ?? []).map((r) => [r.seller_id, r.name])) }} />
        <Filter v={origin} set={setOrigin} opts={{ todos: "Todas origens", ...Object.fromEntries(Object.entries(ORIGINS).map(([k, v]) => [k, v.label])) }} />
        <Filter v={product} set={setProduct} opts={{ todos: "Todos produtos", ...CATS }} />
        <Filter v={status} set={setStatus} opts={{ todos: "Todos status", ...Object.fromEntries(Object.entries(LEAD_STATUS).map(([k, v]) => [k, v.label])) }} />
      </Card>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Vendas da prospecção" value={fromP} format={brl} hint={`de ${brl(total)} no total`} />
        <StatCard label="Conversão" value={totalP ? Math.round((totalV / totalP) * 1000) : 0} format={(n) => (n / 10).toFixed(1).replace(".", ",") + "%"} hint={`${totalP} prospecções → ${totalV} vendas`} />
        <StatCard label="Follow-ups" value={fuDone} hint={`${fuPend} pendentes`} />
        <StatCard label="Pós-vendas realizados" value={asDone} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Produtividade · prospecções por vendedor">
          <BarChart data={prod}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={30} /><Tooltip /><Legend />
            <RBar dataKey="Prospecções" fill="var(--chart-1)" radius={[6, 6, 0, 0]} /><RBar dataKey="Vendas" fill="var(--chart-3)" radius={[6, 6, 0, 0]} /></BarChart>
        </ChartCard>
        <ChartCard title="Conversão (%) · prospecção → venda">
          <BarChart data={prod}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={30} /><Tooltip />
            <RBar dataKey="Conversão" fill="var(--chart-2)" radius={[6, 6, 0, 0]} /></BarChart>
        </ChartCard>
        <ChartCard title="Vendas por produto">
          <PieChart><Pie data={byCat} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={3}>{byCat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={(v: number) => brl(v)} /><Legend /></PieChart>
        </ChartCard>
        <ChartCard title="Leads por origem">
          <PieChart><Pie data={byOrigin} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={3}>{byOrigin.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart>
        </ChartCard>
        <ChartCard title="Performance · pontos e pós-vendas">
          <BarChart data={prod} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" /><XAxis type="number" tick={{ fontSize: 11 }} /><YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={60} /><Tooltip /><Legend />
            <RBar dataKey="Pontos" fill="var(--chart-5)" radius={[0, 6, 6, 0]} /><RBar dataKey="Pós-vendas" fill="var(--chart-4)" radius={[0, 6, 6, 0]} /></BarChart>
        </ChartCard>
        <ChartCard title="Follow-ups realizados × pendentes">
          <PieChart><Pie data={[{ name: "Realizados", value: fuDone }, { name: "Pendentes", value: fuPend }]} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}><Cell fill="var(--success)" /><Cell fill="var(--tim-red)" /></Pie><Tooltip /><Legend /></PieChart>
        </ChartCard>
      </div>
    </div>
  );
}

function Filter({ v, set, opts }: { v: string; set: (v: string) => void; opts: Record<string, string> }) {
  return (
    <Select value={v} onValueChange={set}><SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
      <SelectContent>{Object.entries(opts).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent></Select>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <Card>
      <h3 className="mb-3 font-display font-bold">{title}</h3>
      <div className="h-64"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>
    </Card>
  );
}
