import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — TIM FORCE" },
      { name: "description", content: "Acesse o TIM FORCE e acompanhe sua prospecção, metas e ranking." },
      { property: "og:title", content: "Entrar — TIM FORCE" },
      { property: "og:description", content: "Acesse sua força de vendas gamificada." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => data.user && navigate({ to: "/inicio" }));
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return toast.error("E-mail ou senha inválidos");
      navigate({ to: "/inicio" });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: window.location.origin + "/inicio", data: { full_name: name } },
      });
      setBusy(false);
      if (error) return toast.error(error.message);
      if (data.session) navigate({ to: "/inicio" });
      else { toast.success("Conta criada! Confirme pelo link enviado ao seu e-mail."); setMode("in"); }
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-hero p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-card px-3 py-2"><img src="/tim-logo.png" alt="TIM" className="h-6" /></div>
          <span className="font-display text-2xl font-extrabold">FORCE</span>
        </div>
        <div>
          <h1 className="font-display text-5xl font-extrabold leading-tight">Prospecção que<br />vira resultado.</h1>
          <p className="mt-4 max-w-md text-primary-foreground/80">PROSPECTAR → CONECTAR → VENDER → CUIDAR → FIDELIZAR</p>
        </div>
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-primary-glow/30 blur-3xl" />
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5 animate-rise">
          <div className="lg:hidden flex items-center gap-2">
            <img src="/tim-logo.png" alt="TIM" className="h-7" /><span className="font-display text-2xl font-extrabold">FORCE</span>
          </div>
          <div>
            <h2 className="font-display text-3xl font-extrabold">{mode === "in" ? "Bem-vindo de volta" : "Criar conta"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{mode === "in" ? "Entre para ver suas missões de hoje." : "O primeiro cadastro vira gerente da loja demo; os seguintes entram como vendedores."}</p>
          </div>
          {mode === "up" && (
            <div className="space-y-1.5"><Label>Seu nome</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
          )}
          <div className="space-y-1.5"><Label>E-mail</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div className="space-y-1.5"><Label>Senha</Label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} /></div>
          <Button disabled={busy} className="h-12 w-full rounded-xl text-base font-bold shadow-glow">{mode === "in" ? "Entrar" : "Criar conta"}</Button>
          <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="w-full text-sm font-semibold text-primary">
            {mode === "in" ? "Não tem conta? Cadastre-se" : "Já tenho conta"}
          </button>
        </form>
      </div>
    </div>
  );
}
