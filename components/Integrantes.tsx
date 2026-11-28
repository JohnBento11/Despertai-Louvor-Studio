"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Perfil } from "@/lib/auth";

export default function Integrantes() {
  const [lista, setLista] = useState<Perfil[]>([]);
  const carregar = useCallback(async () => {
    const { data } = await supabase.from("profiles").select("*").order("nome");
    setLista((data ?? []) as Perfil[]);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);
  async function mudar(p: Perfil, papel: string, estudio: boolean) {
    await supabase.rpc("definir_acesso", { alvo: p.id, novo_papel: papel, novo_estudio: estudio });
    carregar();
  }
  return (
    <section className="space-y-3 rounded-3xl border border-bege-200 p-4">
      <h2 className="font-semibold">Integrantes e permissões</h2>
      {lista.map((p) => (
        <div key={p.id} className="flex items-center justify-between gap-2 border-t border-bege-100 pt-3">
          <b className="truncate">{p.nome || "Sem nome"}</b>
          <span className="flex shrink-0 gap-2 text-xs font-semibold">
            <button onClick={() => mudar(p, p.papel === "lider" ? "integrante" : "lider", p.estudio_autorizado)} className={`rounded-full px-3 py-2 ${p.papel === "lider" ? "bg-laranja-500 text-white" : "bg-bege-100"}`}>Líder</button>
            <button onClick={() => mudar(p, p.papel, !p.estudio_autorizado)} className={`rounded-full px-3 py-2 ${p.estudio_autorizado ? "bg-laranja-500 text-white" : "bg-bege-100"}`}>Estúdio</button>
          </span>
        </div>
      ))}
    </section>
  );
}
