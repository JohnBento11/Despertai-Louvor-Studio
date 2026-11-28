"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import Integrantes from "@/components/Integrantes";

/* eslint-disable @typescript-eslint/no-explicit-any */
const campo = "w-full rounded-2xl border border-bege-200 bg-white px-4 py-3 text-base outline-none focus:border-laranja-500";
const fmt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });

export default function Escalas() {
  const { perfil } = useAuth();
  const lider = perfil?.papel === "lider";
  const [cultos, setCultos] = useState<any[]>([]);
  const [sel, setSel] = useState("");
  const [escala, setEscala] = useState<any[]>([]);
  const [rep, setRep] = useState<any[]>([]);
  const [pessoas, setPessoas] = useState<any[]>([]);
  const [musicas, setMusicas] = useState<any[]>([]);
  const [pessoa, setPessoa] = useState("");
  const [funcao, setFuncao] = useState("");
  const [musica, setMusica] = useState("");

  const base = useCallback(async () => {
    const hoje = new Date().toISOString().slice(0, 10);
    const { data } = await supabase.from("cultos").select("*").gte("data", hoje).order("data");
    setCultos(data ?? []);
    setSel((s) => s || data?.[0]?.id || "");
    const p = await supabase.from("profiles").select("id,nome").order("nome");
    const m = await supabase.from("musicas").select("id,nome").order("nome");
    setPessoas(p.data ?? []); setMusicas(m.data ?? []);
  }, []);
  const detalhe = useCallback(async () => {
    if (!sel) { setEscala([]); setRep([]); return; }
    const e = await supabase.from("escalas").select("id,funcao,presenca,profiles(nome)").eq("culto_id", sel);
    const r = await supabase.from("repertorio").select("id,ordem,musicas(nome,tom,bpm)").eq("culto_id", sel).order("ordem");
    setEscala(e.data ?? []); setRep(r.data ?? []);
  }, [sel]);
  useEffect(() => { base(); }, [base]);
  useEffect(() => { detalhe(); }, [detalhe]);

  async function escalar() {
    await supabase.from("escalas").insert({ culto_id: sel, user_id: pessoa, funcao: funcao || "Vocal" });
    setPessoa(""); setFuncao(""); detalhe();
  }
  async function addMusica() {
    await supabase.from("repertorio").insert({ culto_id: sel, musica_id: musica, ordem: rep.length + 1 });
    setMusica(""); detalhe();
  }
  const tirar = async (tabela: string, id: string) => { await supabase.from(tabela).delete().eq("id", id); detalhe(); };
  const cor = (p: string) => (p === "confirmado" ? "bg-green-100 text-green-700" : p === "ausente" ? "bg-red-100 text-red-700" : "bg-bege-100 text-grafite-500");

  return (
    <section className="space-y-4 p-5 pt-[calc(env(safe-area-inset-top)+1.5rem)]">
      <h1 className="text-2xl font-bold">Escalas</h1>
      {!cultos.length && <p className="text-grafite-500">Nenhum culto agendado. {lider && "Crie um no Início."}</p>}
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {cultos.map((c) => (
          <button key={c.id} onClick={() => setSel(c.id)} className={`shrink-0 rounded-2xl px-4 py-3 text-left text-sm ${sel === c.id ? "bg-laranja-500 text-white" : "bg-bege-100"}`}>
            <b className="block">{c.titulo}</b><span className="capitalize">{fmt(c.data)}</span>
          </button>
        ))}
      </div>
      {sel && (
        <>
          <div className="space-y-3 rounded-3xl border border-bege-200 p-4">
            <h2 className="font-semibold">Quem toca e canta</h2>
            {!escala.length && <p className="text-grafite-500">Ninguém escalado ainda.</p>}
            {escala.map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-2">
                <span><b>{e.profiles?.nome || "Sem nome"}</b> <span className="text-grafite-500">· {e.funcao}</span></span>
                <span className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${cor(e.presenca)}`}>{e.presenca}</span>
                  {lider && <button onClick={() => tirar("escalas", e.id)} className="text-lg text-grafite-400" aria-label="Remover">✕</button>}
                </span>
              </div>
            ))}
            {lider && (
              <div className="space-y-2 border-t border-bege-100 pt-3">
                <select className={campo} value={pessoa} onChange={(e) => setPessoa(e.target.value)}>
                  <option value="">Escolher integrante</option>
                  {pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome || p.id.slice(0, 6)}</option>)}
                </select>
                <input className={campo} placeholder="Função (Soprano, Teclado...)" value={funcao} onChange={(e) => setFuncao(e.target.value)} />
                <button disabled={!pessoa} onClick={escalar} className="w-full rounded-2xl bg-laranja-500 py-3 font-semibold text-white disabled:opacity-50">Escalar</button>
              </div>
            )}
          </div>
          <div className="space-y-3 rounded-3xl border border-bege-200 p-4">
            <h2 className="font-semibold">Repertório</h2>
            {!rep.length && <p className="text-grafite-500">Nenhuma música escolhida.</p>}
            {rep.map((r) => (
              <div key={r.id} className="flex items-center justify-between">
                <span>{r.ordem}. <b>{r.musicas?.nome}</b> <span className="text-grafite-500">{r.musicas?.tom}</span></span>
                {lider && <button onClick={() => tirar("repertorio", r.id)} className="text-lg text-grafite-400" aria-label="Remover">✕</button>}
              </div>
            ))}
            {lider && (
              <div className="space-y-2 border-t border-bege-100 pt-3">
                <select className={campo} value={musica} onChange={(e) => setMusica(e.target.value)}>
                  <option value="">Escolher música</option>
                  {musicas.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
                </select>
                <button disabled={!musica} onClick={addMusica} className="w-full rounded-2xl bg-laranja-500 py-3 font-semibold text-white disabled:opacity-50">Adicionar ao repertório</button>
              </div>
            )}
          </div>
        </>
      )}
      {lider && <Integrantes />}
    </section>
  );
}
