import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Lock, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { quickLogin, QUICK_USERS } from "@/lib/quick-login.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — TIM FORCE" },
      { name: "description", content: "Escolha seu nome e entre no TIM FORCE." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
      { property: "og:title", content: "Entrar — TIM FORCE" },
      { property: "og:description", content: "Acesse sua força de vendas gamificada." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const login = useServerFn(quickLogin);
  const [busy, setBusy] = useState<string | null>(null);
  const [askPin, setAskPin] = useState(false);
  const [pin, setPin] = useState("");

  async function enter(key: "douglas" | "felipe" | "thomas" | "thayna" | "vitor", p?: string) {
    setBusy(key);
    try {
      await supabase.auth.signOut();
      qc.clear();
      const r = await login({ data: { key, pin: p } });
      if (!r.ok) return void toast.error(r.error);
      await supabase.auth.setSession({ access_token: r.access_token, refresh_token: r.refresh_token });
      navigate({ to: "/inicio" });
    } catch {
      toast.error("Não foi possível entrar");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm space-y-5 animate-rise">
        <div className="mb-6 flex items-center justify-center gap-2">
          <img src="/tim-logo.png" alt="TIM" className="h-9" /><span className="font-display text-3xl font-extrabold">FORCE</span>
        </div>
        <h1 className="text-center font-display text-2xl font-extrabold">Quem é você?</h1>
        <div className="space-y-2">
          {QUICK_USERS.map((u) => (
            <button key={u.key} disabled={!!busy} onClick={() => enter(u.key)}
              className="flex w-full items-center justify-between rounded-2xl border bg-card px-5 py-4 text-left text-lg font-bold shadow-card transition-all active:scale-[0.98] hover:border-primary disabled:opacity-60">
              {busy === u.key ? "Entrando..." : u.label}
              <ChevronRight className="h-5 w-5 text-primary" />
            </button>
          ))}
          <button disabled={!!busy} onClick={() => setAskPin((v) => !v)}
            className="flex w-full items-center justify-between rounded-2xl bg-sidebar px-5 py-4 text-left text-lg font-bold text-sidebar-foreground shadow-card transition-all active:scale-[0.98]">
            Vitor <span className="flex items-center gap-1 text-xs font-semibold opacity-70"><Lock className="h-4 w-4" /> Administração</span>
          </button>
          {askPin && (
            <form onSubmit={(e) => { e.preventDefault(); enter("vitor", pin); }} className="flex gap-2 pt-1">
              <Input type="password" inputMode="numeric" autoFocus placeholder="Senha" value={pin} onChange={(e) => setPin(e.target.value)} className="h-12" />
              <Button disabled={!!busy || !pin} className="h-12 px-5 font-bold">{busy === "vitor" ? "..." : "Entrar"}</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
