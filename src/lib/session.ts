import { useQuery, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Me = {
  userId: string;
  email: string;
  name: string;
  roles: string[];
  isManager: boolean;
  seller: { id: string; name: string; monthly_goal: number; daily_prospect_goal: number; avatar_color: string } | null;
  store: { id: string; name: string; monthly_goal: number; working_days: number; min_daily_prospects: number } | null;
};

const MANAGER_ROLES = ["admin", "diretor", "coordenador", "gerente", "subgerente"];

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async (): Promise<Me | null> => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return null;
    const uid = u.user.id;
    const [{ data: profile }, { data: roles }, { data: seller }] = await Promise.all([
      supabase.from("profiles").select("full_name, store_id").eq("id", uid).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", uid),
      supabase.from("sellers").select("id, name, monthly_goal, daily_prospect_goal, avatar_color").eq("user_id", uid).maybeSingle(),
    ]);
    const { data: store } = profile?.store_id
      ? await supabase.from("stores").select("id, name, monthly_goal, working_days, min_daily_prospects").eq("id", profile.store_id).maybeSingle()
      : { data: null };
    const r = (roles ?? []).map((x) => x.role as string);
    return {
      userId: uid,
      email: u.user.email ?? "",
      name: seller?.name ?? profile?.full_name ?? "Usuário",
      roles: r,
      isManager: r.some((x) => MANAGER_ROLES.includes(x)),
      seller: seller ? { ...seller, monthly_goal: Number(seller.monthly_goal) } : null,
      store: store ? { ...store, monthly_goal: Number(store.monthly_goal) } : null,
    };
  },
  staleTime: 60_000,
});

export function useMe() {
  return useQuery(meQuery);
}

export type RankRow = {
  seller_id: string;
  name: string;
  avatar_color: string;
  monthly_goal: number;
  daily_prospect_goal: number;
  points: number;
  prospeccoes: number;
  followups: number;
  vendas: number;
  pos_vendas: number;
  revenue: number;
  today_prospeccoes: number;
  last_activity: string | null;
};

export function useRanking(since: string, key = "mes") {
  return useQuery({
    queryKey: ["ranking", key],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("team_ranking", { _since: since });
      if (error) throw error;
      return (data ?? [])
        .map((r) => ({
          ...r,
          monthly_goal: Number(r.monthly_goal),
          points: Number(r.points),
          prospeccoes: Number(r.prospeccoes),
          followups: Number(r.followups),
          vendas: Number(r.vendas),
          pos_vendas: Number(r.pos_vendas),
          revenue: Number(r.revenue),
          today_prospeccoes: Number(r.today_prospeccoes),
        }))
        .sort((a, b) => b.points - a.points) as RankRow[];
    },
  });
}

export function useTotalPoints(sellerId?: string) {
  return useQuery({
    queryKey: ["total-points", sellerId],
    enabled: !!sellerId,
    queryFn: async () => {
      const { data } = await supabase.rpc("seller_total_points", { _seller: sellerId! });
      return Number(data ?? 0);
    },
  });
}
