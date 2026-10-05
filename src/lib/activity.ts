import { supabase } from "@/integrations/supabase/client";
import { celebrate, floatPoints } from "@/lib/fx";
import { levelFor } from "@/lib/constants";
import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const DEFAULT_POINTS: Record<string, number> = {
  prospeccao: 5, primeiro_contato: 10, follow_up: 10, agendamento: 20, venda: 50, pos_venda: 15, indicacao: 20, recuperacao: 30,
};

async function totalPoints(sellerId: string) {
  const { data } = await supabase.rpc("seller_total_points", { _seller: sellerId });
  return Number(data ?? 0);
}

/** Records an activity, shows points feedback, level-up and refreshes data. */
export async function recordActivity(
  qc: QueryClient,
  sellerId: string | null | undefined,
  input: { type: string; customer_id?: string | null; lead_id?: string | null; channel?: string | null; result?: string | null; notes?: string | null; seller_id?: string | null },
) {
  const sid = input.seller_id ?? sellerId;
  const before = sid ? await totalPoints(sid) : 0;
  const { error } = await supabase.from("activities").insert({ ...input, seller_id: sid ?? undefined });
  if (error) {
    toast.error("Não foi possível registrar: " + error.message);
    return false;
  }
  const after = sid ? await totalPoints(sid) : 0;
  const gained = after - before || DEFAULT_POINTS[input.type] || 0;
  if (gained > 0) floatPoints(`+${gained} PONTOS 🚀`);
  if (gained >= 100) setTimeout(() => toast.success("🏆 CICLO COMPLETO! Bônus de pontos liberado."), 900);
  if (sid && levelFor(after).level.name !== levelFor(before).level.name) {
    setTimeout(() => {
      celebrate();
      toast.success(`LEVEL UP! Você agora é ${levelFor(after).level.emoji} ${levelFor(after).level.name}`);
    }, 1200);
  }
  qc.invalidateQueries();
  return true;
}
