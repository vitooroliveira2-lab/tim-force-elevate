export const INTERESTS: Record<string, string> = {
  linha_nova: "Linha nova",
  portabilidade: "Portabilidade",
  controle: "Plano Controle",
  pos_pago: "Pós-pago",
  familia: "Família",
  aparelho: "Aparelho",
  upgrade: "Upgrade",
  acessorios: "Acessórios",
  seguro: "Seguro",
  internet: "Internet",
  outro: "Outro",
};

export const LEAD_STATUS: Record<string, { label: string; tone: string }> = {
  interessado: { label: "Interessado", tone: "bg-primary/10 text-primary" },
  sem_interesse: { label: "Não tem interesse", tone: "bg-muted text-muted-foreground" },
  nao_retornou: { label: "Não retornou contato", tone: "bg-warning/20 text-foreground" },
  visita_agendada: { label: "Visita agendada", tone: "bg-accent text-accent-foreground" },
  venda_realizada: { label: "Venda feita", tone: "bg-success/15 text-success" },
};

export function leadStatusLabel(status: string) {
  return LEAD_STATUS[status]?.label ?? ({ novo_lead: "Interessado", primeiro_contato: "Interessado", proposta_enviada: "Interessado", follow_up: "Não retornou contato", perdido: "Não tem interesse" } as Record<string, string>)[status] ?? status;
}

export const ORIGINS: Record<string, { label: string; emoji: string }> = {
  whatsapp: { label: "WhatsApp", emoji: "📱" },
  ligacao: { label: "Ligação", emoji: "📞" },
  presencial: { label: "Presencial", emoji: "👤" },
  instagram: { label: "Instagram", emoji: "📲" },
  cliente_antigo: { label: "Cliente antigo", emoji: "🔄" },
  indicacao: { label: "Indicação", emoji: "🎯" },
};

export const ACTIVITY_TYPES: Record<string, { label: string; emoji: string }> = {
  prospeccao: { label: "Prospecção", emoji: "🎯" },
  primeiro_contato: { label: "Primeiro contato", emoji: "👋" },
  follow_up: { label: "Follow-up", emoji: "🔁" },
  agendamento: { label: "Agendamento", emoji: "📅" },
  venda: { label: "Venda", emoji: "💰" },
  pos_venda: { label: "Pós-venda", emoji: "💙" },
  indicacao: { label: "Indicação", emoji: "🤝" },
  recuperacao: { label: "Recuperação", emoji: "🔄" },
};

export const AFTER_SALE_OUTCOMES: Record<string, string> = {
  satisfeito: "Cliente satisfeito",
  duvida: "Cliente com dúvida",
  problema_tecnico: "Problema técnico",
  interesse_acessorio: "Interesse em acessório",
  interesse_produto: "Interesse em outro produto",
  indicacao: "Indicação",
  nova_oportunidade: "Nova oportunidade",
};

export const GOAL_TYPES: Record<string, string> = {
  faturamento: "Faturamento (R$)",
  aparelhos: "Aparelhos",
  seguros: "Seguros",
  controle: "Controle",
  pos_pago: "Pós-pago",
  acessorios: "Acessórios",
  upgrade: "Upgrade",
  prospeccao: "Prospecção",
  pos_venda: "Pós-venda",
};

export const LEVELS = [
  { name: "BRONZE", emoji: "🥉", min: 0, max: 499, cls: "bg-bronze" },
  { name: "PRATA", emoji: "🥈", min: 500, max: 999, cls: "bg-silver" },
  { name: "OURO", emoji: "🥇", min: 1000, max: 1999, cls: "bg-gold" },
  { name: "DIAMANTE", emoji: "💎", min: 2000, max: Infinity, cls: "bg-primary-glow" },
];

export function levelFor(points: number) {
  const idx = LEVELS.findIndex((l) => points >= l.min && points <= l.max);
  const level = LEVELS[Math.max(0, idx)];
  const next = LEVELS[idx + 1];
  const pct = next ? ((points - level.min) / (next.min - level.min)) * 100 : 100;
  return { level, next, pct, toNext: next ? next.min - points : 0 };
}

export const brl = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n || 0);

export const fmtDate = (d: string | Date | null | undefined, withTime = false) => {
  if (!d) return "—";
  const date = new Date(d);
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
};

export function sinceFor(period: "hoje" | "semana" | "mes") {
  const d = new Date();
  if (period === "hoje") d.setHours(0, 0, 0, 0);
  else if (period === "semana") d.setDate(d.getDate() - 7);
  else d.setDate(d.getDate() - 30);
  return d.toISOString();
}

export function statusFor(pctActivity: number) {
  if (pctActivity >= 80) return { label: "Excelente", dot: "bg-success", text: "text-success", emoji: "🟢" };
  if (pctActivity >= 50) return { label: "Atenção", dot: "bg-warning", text: "text-foreground", emoji: "🟡" };
  return { label: "Baixa atividade", dot: "bg-destructive", text: "text-destructive", emoji: "🔴" };
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

/** Average daily prospecting over ~26 working days vs. the seller's daily minimum (in %). */
export function activityPct(r: { prospeccoes: number; daily_prospect_goal: number }) {
  return (r.prospeccoes / 26 / Math.max(1, r.daily_prospect_goal)) * 100;
}
