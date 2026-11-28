"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

const campo = "w-full rounded-2xl border border-bege-200 bg-white px-4 py-3 text-base outline-none focus:border-laranja-500";
const botao = "w-full rounded-2xl bg-laranja-500 py-3.5 font-semibold text-white active:bg-laranja-600 disabled:opacity-50";

export default function PainelLider({ aoSalvar }: { aoSalvar: () => void }) {
  const { user } = useAuth();
  const [titulo, setTitulo] = useState("");
  const [data, setData] = useState("");
  const [aviso, setAviso] = useState("");
  const [msg, setMsg] = useState("");

  async function criarCulto() {
    const { error } = await supabase.from("cultos").insert({ titulo, data });
    setMsg(error ? error.message : "Culto criado."); if (!error) { setTitulo(""); setData(""); aoSalvar(); }
  }
  async function criarAviso() {
    const { error } = await supabase.from("avisos").insert({ texto: aviso, autor: user?.id });
    setMsg(error ? error.message : "Aviso publicado."); if (!error) { setAviso(""); aoSalvar(); }
  }

  return (
    <section className="rounded-3xl border border-laranja-200 bg-laranja-50 p-5 space-y-3">
      <h2 className="font-semibold text-laranja-700">Painel do líder</h2>
      <input className={campo} placeholder="Nome do culto" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      <input className={campo} type="date" value={data} onChange={(e) => setData(e.target.value)} />
      <button className={botao} disabled={!titulo || !data} onClick={criarCulto}>Criar culto</button>
      <textarea className={campo} rows={2} placeholder="Novo aviso para o ministério" value={aviso} onChange={(e) => setAviso(e.target.value)} />
      <button className={botao} disabled={!aviso} onClick={criarAviso}>Publicar aviso</button>
      {msg && <p className="text-sm text-grafite-700">{msg}</p>}
    </section>
  );
}
