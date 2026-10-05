import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const startOfDay = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString(); };
const daysAgo = (n: number) => new Date(Date.now() - n * 864e5).toISOString();

async function countActs(type: string | null, from: string, to?: string, sellerId?: string) {
  let q = supabase.from("activities").select("id", { count: "exact", head: true }).gte("created_at", from);
  if (type) q = q.eq("type", type);
  if (to) q = q.lt("created_at", to);
  if (sellerId) q = q.eq("seller_id", sellerId);
  return (await q).count ?? 0;
}

export function useManagerStats() {
  return useQuery({
    queryKey: ["manager-stats"],
    queryFn: async () => {
      const d30 = daysAgo(30), d60 = daysAgo(60);
      const [today, month, prev, fuPending, posDone, posPrev, salesRes, contacted] = await Promise.all([
        countActs("prospeccao", startOfDay()),
        countActs("prospeccao", d30),
        countActs("prospeccao", d60, d30),
        supabase.from("follow_ups").select("id", { count: "exact", head: true }).eq("done", false).then((r) => r.count ?? 0),
        countActs("pos_venda", d30),
        countActs("pos_venda", d60, d30),
        supabase.from("sales").select("amount, from_prospection").gte("sold_at", d30),
        supabase.from("customers").select("id", { count: "exact", head: true }).gte("last_contact", d30).then((r) => r.count ?? 0),
      ]);
      const sales = salesRes.data ?? [];
      const fromP = sales.filter((s) => s.from_prospection);
      return {
        today, month, trend: prev ? Math.round(((month - prev) / prev) * 100) : 0,
        fuPending, posDone, posTrend: posPrev ? Math.round(((posDone - posPrev) / posPrev) * 100) : 0,
        contacted,
        salesFromP: fromP.reduce((a, s) => a + Number(s.amount), 0),
        salesTotal: sales.reduce((a, s) => a + Number(s.amount), 0),
        salesCount: fromP.length,
        conversion: month ? (fromP.length / month) * 100 : 0,
      };
    },
  });
}

export function useTodayCounts(sellerId?: string) {
  return useQuery({
    queryKey: ["today-counts", sellerId],
    enabled: !!sellerId,
    queryFn: async () => {
      const { data } = await supabase.from("activities").select("type").eq("seller_id", sellerId!).gte("created_at", startOfDay());
      const counts: Record<string, number> = {};
      for (const a of data ?? []) counts[a.type] = (counts[a.type] ?? 0) + 1;
      return counts;
    },
  });
}

export function useMissionCounts(sellerId?: string) {
  return useQuery({
    queryKey: ["mission-counts", sellerId],
    enabled: !!sellerId,
    queryFn: async () => {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const week = new Date(today); week.setDate(today.getDate() - ((today.getDay() + 6) % 7));
      const month = new Date(now.getFullYear(), now.getMonth(), 1);
      const { data, error } = await supabase.from("activities").select("type, created_at").eq("seller_id", sellerId ?? "").gte("created_at", month < week ? month.toISOString() : week.toISOString()).order("created_at", { ascending: false }).limit(5000);
      if (error) throw error;
      const counts: Record<"daily" | "weekly" | "monthly", Record<string, number>> = { daily: {}, weekly: {}, monthly: {} };
      for (const activity of data ?? []) {
        const time = new Date(activity.created_at);
        if (time >= month) counts.monthly[activity.type] = (counts.monthly[activity.type] ?? 0) + 1;
        if (time >= week) counts.weekly[activity.type] = (counts.weekly[activity.type] ?? 0) + 1;
        if (time >= today) counts.daily[activity.type] = (counts.daily[activity.type] ?? 0) + 1;
      }
      return counts;
    },
  });
}

export function useMissions() {
  return useQuery({
    queryKey: ["missions"],
    queryFn: async () => (await supabase.from("missions").select("*").eq("active", true).order("points", { ascending: false })).data ?? [],
  });
}

export function useStreak(sellerId?: string) {
  return useQuery({
    queryKey: ["streak", sellerId],
    enabled: !!sellerId,
    queryFn: async () => {
      const { data } = await supabase.from("activities").select("created_at").eq("seller_id", sellerId!).eq("type", "prospeccao").gte("created_at", daysAgo(40)).limit(1000);
      const days = new Set((data ?? []).map((a) => new Date(a.created_at).toDateString()));
      let streak = 0;
      const d = new Date();
      if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
      for (let i = 0; i < 40; i++) {
        if (d.getDay() === 0) { d.setDate(d.getDate() - 1); continue; }
        if (!days.has(d.toDateString())) break;
        streak++;
        d.setDate(d.getDate() - 1);
      }
      return streak;
    },
  });
}

export function useChallenges() {
  return useQuery({
    queryKey: ["challenges"],
    queryFn: async () => (await supabase.from("challenges").select("*").order("start_date", { ascending: false })).data ?? [],
  });
}

export function useChallengeProgress(id?: string) {
  return useQuery({
    queryKey: ["challenge-progress", id],
    enabled: !!id,
    queryFn: async () => ((await supabase.rpc("challenge_progress", { _challenge: id! })).data ?? []).map((r) => ({ ...r, progress: Number(r.progress) })),
  });
}

export function usePendingAfterSales() {
  return useQuery({
    queryKey: ["after-sales-pending"],
    queryFn: async () =>
      (await supabase.from("after_sales").select("id, due_at, customer_id, seller_id, customers(name, phone, whatsapp), sales(product, sold_at), sellers(name)").is("done_at", null).order("due_at").limit(200)).data ?? [],
  });
}

export function usePendingFollowUps() {
  return useQuery({
    queryKey: ["followups-pending"],
    queryFn: async () =>
      (await supabase.from("follow_ups").select("id, due_at, customer_id, customers(name, whatsapp, interest)").eq("done", false).order("due_at").limit(200)).data ?? [],
  });
}
