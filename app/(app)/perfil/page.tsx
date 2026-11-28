"use client";
import { useAuth } from "@/lib/auth";

export default function Perfil() {
  const { user, perfil, sair } = useAuth();
  return (
    <section className="space-y-4 p-5 pt-[calc(env(safe-area-inset-top)+1.5rem)]">
      <h1 className="text-2xl font-bold">Perfil</h1>
      <div className="rounded-3xl bg-bege-100 p-5">
        <p className="text-lg font-semibold">{perfil?.nome || "Sem nome"}</p>
        <p className="text-grafite-500">{user?.email}</p>
        <p className="mt-2 inline-block rounded-full bg-laranja-100 px-3 py-1 text-xs font-semibold text-laranja-700">
          {perfil?.papel === "lider" ? "Líder" : "Integrante"}
        </p>
      </div>
      <div className="rounded-3xl border border-bege-200 p-5 text-sm text-grafite-700 space-y-2">
        <p className="font-semibold text-grafite-900">Instalar na tela inicial</p>
        <p><b>iPhone (Safari):</b> toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p>
        <p><b>Android (Chrome):</b> toque no menu ⋮ e em “Instalar aplicativo”.</p>
      </div>
      <button onClick={sair} className="w-full rounded-2xl bg-bege-100 py-3.5 font-semibold text-grafite-700 active:bg-bege-200">Sair da conta</button>
    </section>
  );
}
