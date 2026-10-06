import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const QUICK_USERS = [
  { key: "douglas", label: "Douglas", sellerId: "00000000-0000-0000-0000-0000000000a1" },
  { key: "felipe", label: "Felipe", sellerId: "00000000-0000-0000-0000-0000000000a3" },
  { key: "thomas", label: "Thomas", sellerId: "00000000-0000-0000-0000-0000000000a4" },
  { key: "thayna", label: "Thayna", sellerId: "00000000-0000-0000-0000-0000000000a2" },
] as const;

const STORE = "00000000-0000-0000-0000-000000000001";

export const quickLogin = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ key: z.enum(["douglas", "felipe", "thomas", "thayna", "vitor"]), pin: z.string().max(50).optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    const { createHmac, createHash, timingSafeEqual } = await import("node:crypto");
    const isAdmin = data.key === "vitor";
    if (isAdmin) {
      const expected = process.env["ADMIN_PIN"] ?? "";
      const a = createHash("sha256").update(data.pin ?? "").digest();
      const b = createHash("sha256").update(expected).digest();
      if (!expected || !timingSafeEqual(a, b)) return { ok: false as const, error: "Senha incorreta" };
    }
    const secret = process.env["QUICK_LOGIN_SECRET"]!;
    const email = `${data.key}@timforce.app`;
    const password = createHmac("sha256", secret).update(email).digest("hex");
    const name = isAdmin ? "Vitor" : QUICK_USERS.find((u) => u.key === data.key)!.label;

    const { createClient } = await import("@supabase/supabase-js");
    const anon = createClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    let res = await anon.auth.signInWithPassword({ email, password });
    if (res.error) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const created = await supabaseAdmin.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { full_name: name },
      });
      if (created.error || !created.data.user) return { ok: false as const, error: "Não foi possível entrar" };
      const uid = created.data.user.id;
      await supabaseAdmin.from("sellers").update({ user_id: null }).eq("user_id", uid);
      await supabaseAdmin.from("user_roles").delete().eq("user_id", uid);
      await supabaseAdmin.from("profiles").upsert({ id: uid, full_name: name, store_id: STORE });
      if (isAdmin) {
        await supabaseAdmin.from("user_roles").insert([{ user_id: uid, role: "admin" }, { user_id: uid, role: "gerente" }]);
      } else {
        const sellerId = QUICK_USERS.find((u) => u.key === data.key)!.sellerId;
        await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: "vendedor" });
        await supabaseAdmin.from("sellers").update({ user_id: uid, active: true }).eq("id", sellerId);
      }
      res = await anon.auth.signInWithPassword({ email, password });
      if (res.error || !res.data.session) return { ok: false as const, error: "Não foi possível entrar" };
    }
    const s = res.data.session!;
    return { ok: true as const, access_token: s.access_token, refresh_token: s.refresh_token };
  });
