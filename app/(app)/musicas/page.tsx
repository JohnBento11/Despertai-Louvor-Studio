"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

type M = { id: string; nome: string; artista: string | null; tom: string | null; bpm: number | null; letra: string | null; cifra: string | null; link_audio: string | null };
const campo = "w-full rounded-2xl border border-bege-200 bg-white px-4 py-3 text-base outline-none focus:border-laranja-500";

export default function Musicas() {
  const { perfil } = useAuth();
  const lider = perfil?.papel === "lider";
  const [lista, setLista] = useState<M[]>([]);
  const [busca, setBusca] = useState("");
  const [aberta, setAberta] = useState<string | null>(null);
  const [novo, setNovo] = useState(false);
  const [f, setF] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const carregar = useCallback(async () => {
    const { data } = await supabase.from("musicas").select("*").order("nome");
    setLista((data ?? []) as M[]);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  async function salvar() {
    const { error } = await supabase.from("musicas").insert({
      nome: f.nome, artista: f.artista || null, tom: f.tom || null, bpm: f.bpm ? Number(f.bpm) : null,
      letra: f.letra || null, cifra: f.cifra || null, link_audio: f.link_audio || null
    });
    if (error) return setMsg(error.message);
    setF({}); setNovo(false); setMsg(""); carregar();
  }
  async function excluir(id: string) {
    if (!confirm("Excluir esta música?")) return;
    await supabase.from("musicas").delete().eq("id", id); setAberta(null); carregar();
  }

  const q = busca.toLowerCase();
  const filtrada = lista.filter((m) => `${m.nome} ${m.artista ?? ""} ${m.tom ?? ""}`.toLowerCase().includes(q));

  return (
    <section className="space-y-4 p-5 pt-[calc(env(safe-area-inset-top)+1.5rem)]">
      <h1 className="text-2xl font-bold">Músicas</h1>
      <input className={campo} placeholder="Buscar por nome, artista ou tom" value={busca} onChange={(e) => setBusca(e.target.value)} />
      {lider && (
        <button onClick={() => setNovo(!novo)} className="w-full rounded-2xl bg-laranja-500 py-3.5 font-semibold text-white active:bg-laranja-600">
          {novo ? "Fechar" : "+ Nova música"}
        </button>
      )}
      {novo && (
        <div className="space-y-3 rounded-3xl bg-laranja-50 p-4">
          <input className={campo} placeholder="Nome da música *" value={f.nome ?? ""} onChange={set("nome")} />
          <input className={campo} placeholder="Artista" value={f.artista ?? ""} onChange={set("artista")} />
          <div className="grid grid-cols-2 gap-3">
            <input className={campo} placeholder="Tom (ex.: G)" value={f.tom ?? ""} onChange={set("tom")} />
            <input className={campo} type="number" inputMode="numeric" placeholder="BPM" value={f.bpm ?? ""} onChange={set("bpm")} />
          </div>
          <textarea className={campo} rows={5} placeholder="Letra" value={f.letra ?? ""} onChange={set("letra")} />
          <textarea className={`${campo} font-mono text-sm`} rows={5} placeholder="Cifra" value={f.cifra ?? ""} onChange={set("cifra")} />
          <input className={campo} type="url" placeholder="Link do áudio (YouTube, Drive...)" value={f.link_audio ?? ""} onChange={set("link_audio")} />
          <button disabled={!f.nome} onClick={salvar} className="w-full rounded-2xl bg-laranja-600 py-3.5 font-semibold text-white disabled:opacity-50">Salvar música</button>
          {msg && <p className="text-sm text-laranja-700">{msg}</p>}
        </div>
      )}
      {!filtrada.length && <p className="text-grafite-500">Nenhuma música encontrada.</p>}
      <ul className="space-y-3">
        {filtrada.map((m) => (
          <li key={m.id} className="rounded-3xl border border-bege-200">
            <button onClick={() => setAberta(aberta === m.id ? null : m.id)} className="flex w-full items-center justify-between p-4 text-left">
              <span><b className="block text-lg">{m.nome}</b><span className="text-sm text-grafite-500">{m.artista || "—"}</span></span>
              <span className="flex gap-2 text-xs font-semibold">
                {m.tom && <span className="rounded-full bg-laranja-100 px-2.5 py-1 text-laranja-700">{m.tom}</span>}
                {m.bpm && <span className="rounded-full bg-bege-100 px-2.5 py-1">{m.bpm} bpm</span>}
              </span>
            </button>
            {aberta === m.id && (
              <div className="space-y-3 border-t border-bege-200 p-4">
                {m.link_audio && <a href={m.link_audio} target="_blank" rel="noreferrer" className="block rounded-2xl bg-laranja-500 py-3 text-center font-semibold text-white">▶ Ouvir áudio</a>}
                {m.letra && <div><p className="text-xs font-semibold uppercase text-laranja-700">Letra</p><pre className="whitespace-pre-wrap font-sans leading-relaxed">{m.letra}</pre></div>}
                {m.cifra && <div><p className="text-xs font-semibold uppercase text-laranja-700">Cifra</p><pre className="overflow-x-auto whitespace-pre font-mono text-sm leading-relaxed">{m.cifra}</pre></div>}
                {lider && <button onClick={() => excluir(m.id)} className="w-full rounded-2xl bg-bege-100 py-3 font-semibold text-grafite-700">Excluir música</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
