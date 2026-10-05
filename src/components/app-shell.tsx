import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Home, Target, Users, Trophy, Gauge, HeartHandshake, Filter, Flame, BarChart3, Bell, Settings, LogOut, Menu, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { ActionsProvider, useActions } from "@/components/actions";
import { Avatar } from "@/components/kit";
import { cn } from "@/lib/utils";

const MAIN = [
  { to: "/inicio", label: "Início", icon: Home },
  { to: "/prospeccao", label: "Prospecção", icon: Target },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/ranking", label: "Ranking", icon: Trophy },
  { to: "/performance", label: "Performance", icon: Gauge },
] as const;
const MORE = [
  { to: "/pos-venda", label: "Pós-venda", icon: HeartHandshake },
  { to: "/funil", label: "Funil de vendas", icon: Filter },
  { to: "/desafios", label: "Desafios", icon: Flame },
  { to: "/relatorios", label: "Relatórios", icon: BarChart3, manager: true },
  { to: "/alertas", label: "Alertas", icon: Bell },
  { to: "/admin", label: "Administração", icon: Settings, manager: true },
] as const;

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="rounded-xl bg-card px-2 py-1.5 shadow-card"><img src="/tim-logo.png" alt="TIM" className="h-5 w-auto" /></div>
      <span className="font-display text-lg font-extrabold tracking-tight">FORCE</span>
    </div>
  );
}

function useUnread() {
  return useQuery({
    queryKey: ["unread"],
    queryFn: async () => (await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("read", false)).count ?? 0,
  });
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ActionsProvider>
      <ShellInner>{children}</ShellInner>
    </ActionsProvider>
  );
}

function ShellInner({ children }: { children: ReactNode }) {
  const { data: me } = useMe();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { data: unread } = useUnread();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { open } = useActions();
  const more = MORE.filter((m) => !("manager" in m) || me?.isManager);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const isActive = (to: string) => path === to || path.startsWith(to + "/");

  return (
    <div className="flex min-h-screen w-full">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar p-4 text-sidebar-foreground lg:flex">
        <Logo className="mb-1 px-2 text-sidebar-foreground" />
        <p className="mb-6 px-2 text-[11px] font-semibold text-sidebar-foreground/60">Prospecção que vira resultado.</p>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {[...MAIN, ...more].map((item) => (
            <Link key={item.to} to={item.to}
              className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all",
                isActive(item.to) ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-glow" : "text-sidebar-foreground/80 hover:bg-sidebar-accent")}>
              <item.icon className="h-4 w-4" />
              <span className="flex-1">{item.label}</span>
              {item.to === "/alertas" && !!unread && <span className="rounded-full bg-tim-red px-1.5 text-[10px] font-bold text-primary-foreground">{unread}</span>}
            </Link>
          ))}
        </nav>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-sidebar-accent p-3">
          <Avatar name={me?.name ?? "?"} color={me?.seller?.avatar_color} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{me?.name}</p>
            <p className="text-[11px] text-sidebar-foreground/60">{me?.isManager ? "Gerente" : "Vendedor"}</p>
          </div>
          <button onClick={signOut} aria-label="Sair" className="rounded-lg p-1.5 hover:bg-sidebar"><LogOut className="h-4 w-4" /></button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b bg-card/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <Logo />
          <div className="flex items-center gap-1">
            <Link to="/alertas" className="relative rounded-xl p-2 hover:bg-muted" aria-label="Alertas">
              <Bell className="h-5 w-5" />
              {!!unread && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-tim-red ring-2 ring-card" />}
            </Link>
            <Sheet>
              <SheetTrigger asChild><button className="rounded-xl p-2 hover:bg-muted" aria-label="Menu"><Menu className="h-5 w-5" /></button></SheetTrigger>
              <SheetContent side="right" className="w-72 bg-sidebar text-sidebar-foreground">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <div className="mt-6 flex items-center gap-3 rounded-2xl bg-sidebar-accent p-3">
                  <Avatar name={me?.name ?? "?"} color={me?.seller?.avatar_color} size={40} />
                  <div><p className="font-bold">{me?.name}</p><p className="text-xs text-sidebar-foreground/60">{me?.isManager ? "Gerente" : "Vendedor"}</p></div>
                </div>
                <nav className="mt-4 space-y-1">
                  {more.map((item) => (
                    <Link key={item.to} to={item.to} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold hover:bg-sidebar-accent">
                      <item.icon className="h-4 w-4" /> {item.label}
                    </Link>
                  ))}
                  <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold hover:bg-sidebar-accent"><LogOut className="h-4 w-4" /> Sair</button>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 sm:px-6 lg:pb-10 lg:pt-8">{children}</main>

        {/* Floating quick action */}
        <button onClick={() => open("quick")} aria-label="Registrar prospecção"
          className="fixed bottom-20 right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-hero text-primary-foreground shadow-glow transition-transform active:scale-90 lg:bottom-8 lg:right-8">
          <Plus className="h-7 w-7" />
        </button>

        {/* Mobile bottom nav */}
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 backdrop-blur lg:hidden">
          <div className="grid grid-cols-5">
            {MAIN.map((item) => {
              const active = isActive(item.to);
              return (
                <Link key={item.to} to={item.to} className={cn("flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold transition-colors", active ? "text-primary" : "text-muted-foreground")}>
                  <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-all", active && "bg-accent")}><item.icon className="h-5 w-5" /></span>
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
