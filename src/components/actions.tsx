import { createContext, useContext, useState, type ReactNode } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ContactForm } from "@/components/seller-register";
type Kind = "lead" | "quick" | "followup" | "sale" | "aftersale";
type Preset = { customerId?: string; afterSaleId?: string; leadId?: string };
const Ctx = createContext<{ open: (k: Kind, p?: Preset) => void }>({ open: () => {} });
export const useActions = () => useContext(Ctx);
export function ActionsProvider({ children }: { children: ReactNode }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [preset, setPreset] = useState<Preset>({});
  return <Ctx.Provider value={{ open: (k,p) => { setPreset(p ?? {}); setKind(k); } }}>{children}<Dialog open={kind !== null} onOpenChange={(o) => !o && setKind(null)}><DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">{kind && <ContactForm key={`${kind}-${preset.customerId ?? "new"}`} kind={kind === "aftersale" ? "pos_venda" : kind === "followup" || kind === "sale" ? "follow_up" : "prospeccao"} customerId={preset.customerId} onDone={() => setKind(null)} />}</DialogContent></Dialog></Ctx.Provider>;
}
