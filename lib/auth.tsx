"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export type Perfil = { id: string; nome: string; papel: "lider" | "integrante"; estudio_autorizado: boolean };
type Ctx = { user: User | null; perfil: Perfil | null; carregando: boolean; sair: () => Promise<void> };
const AuthCtx = createContext<Ctx>({ user: null, perfil: null, carregando: true, sair: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const tratar = async (u: User | null) => {
      setUser(u);
      if (u) {
        const { data } = await supabase.from("profiles").select("*").eq("id", u.id).maybeSingle();
        setPerfil(data as Perfil | null);
      } else setPerfil(null);
      setCarregando(false);
    };
    supabase.auth.getSession().then(({ data }) => tratar(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { tratar(s?.user ?? null); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const sair = async () => { await supabase.auth.signOut(); };
  return <AuthCtx.Provider value={{ user, perfil, carregando, sair }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
