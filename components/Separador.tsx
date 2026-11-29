"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

/* eslint-disable @typescript-eslint/no-explicit-any */
const NOMES: Record<string, string> = { vocals: "Voz", drums: "Bateria", bass: "Baixo", other: "Outros (teclado, guitarra, piano...)" };
const btn = "rounded-xl px-3 py-2.5 text-sm font-semibold";

function Player({ linha }: { linha: any }) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [est, setEst] = useState<Record<string, { vol: number; mute: boolean; solo: boolean }>>({});
  const refs = useRef<Record<string, HTMLAudioElement | null>>({});
  const nomes = Object.keys(linha.stems ?? {});

  useEffect(() => {
    (async () => {
      const u: Record<string, string> = {};
      for (const n of nomes) { const { data } = await supabase.storage.from("separacoes").createSignedUrl(linha.stems[n], 3600); if (data) u[n] = data.signedUrl; }
      setUrls(u);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linha.id]);
  useEffect(() => {
    const solo = nomes.some((n) => est[n]?.solo);
    nomes.forEach((n) => {
      const a = refs.current[n], e = est[n] ?? { vol: 1, mute: false, solo: false };
      if (a) { a.volume = Math.min(1, e.vol); a.muted = solo ? !e.solo : e.mute; }
    });
  }, [est, urls]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (n: string, p: object) => setEst((s) => ({ ...s, [n]: { ...(s[n] ?? { vol: 1, mute: false, solo: false }), ...p } }));
  const todos = () => Object.values(refs.current).filter(Boolean) as HTMLAudioElement[];
  const tocar = () => { const t = todos(); const t0 = t[0]?.currentTime ?? 0; t.forEach((a) => { a.currentTime = t0; }); t.forEach((a) => a.play()); };

  return (
    <div className="space-y-3 border-t border-bege-200 p-4">
      <div className="grid grid-cols-2 gap-2">
        <button onClick={tocar} className={`${btn} bg-laranja-500 text-white`}>▶ Tocar tudo</button>
        <button onClick={() => todos().forEach((a) => a.pause())} className={`${btn} bg-bege-100`}>■ Pausar</button>
      </div>
      {nomes.map((n) => {
        const e = est[n] ?? { vol: 1, mute: false, solo: false };
        return (
          <div key={n} className="rounded-2xl bg-bege-50 p-3">
            <audio ref={(el) => { refs.current[n] = el; }} src={urls[n]} preload="auto" />
            <div className="flex items-center justify-between">
              <b>{NOMES[n] ?? n}</b>
              <span className="flex gap-1.5">
                <button onClick={() => set(n, { mute: !e.mute })} className={`${btn} ${e.mute ? "bg-grafite-700 text-white" : "bg-bege-100"}`}>M</button>
                <button onClick={() => set(n, { solo: !e.solo })} className={`${btn} ${e.solo ? "bg-laranja-600 text-white" : "bg-bege-100"}`}>S</button>
                {urls[n] && <a href={urls[n]} target="_blank" rel="noreferrer" className={`${btn} bg-bege-100`}>⬇</a>}
              </span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={e.vol} onChange={(ev) => set(n, { vol: Number(ev.target.value) })} className="mt-2 w-full accent-orange-500" aria-label={`Volume ${NOMES[n] ?? n}`} />
          </div>
        );
      })}
    </div>
  );
}

export default function Separador() {
  const { user } = useAuth();
  const [lista, setLista] = useState<any[]>([]);
  const [aberta, setAberta] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState("");

  const carregar = useCallback(async () => {
    const { data } = await supabase.from("separacoes").select("*").order("criado_em", { ascending: false }).limit(20);
    setLista(data ?? []);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  async function enviar() {
    if (!user || !nome || !arquivos.length) return;
    setEnviando(true); setMsg("");
    try {
      const pasta = `${user.id}/${Date.now()}`, stems: Record<string, string> = {};
      for (const f of arquivos) {
        const rotulo = f.name.replace(/\.[^.]+$/, ""), ext = (f.name.match(/\.[^.]+$/)?.[0] ?? ".mp3").toLowerCase();
        const caminho = `${pasta}/${rotulo.replace(/[^\w-]/g, "_")}${ext}`;
        const up = await supabase.storage.from("separacoes").upload(caminho, f, { contentType: f.type || "audio/mpeg" });
        if (up.error) throw new Error(up.error.message + " (limite: 50 MB por arquivo)");
        stems[rotulo] = caminho;
      }
      const ins = await supabase.from("separacoes").insert({ nome, stems, autor: user.id, status: "concluido" });
      if (ins.error) throw new Error(ins.error.message);
      setNome(""); setArquivos([]); setMsg("Faixas salvas! Toque na música abaixo para ouvir."); carregar();
    } catch (e: any) { setMsg("Erro: " + (e?.message ?? e)); } finally { setEnviando(false); }
  }
  async function apagar(l: any) {
    if (!confirm("Apagar esta música e suas faixas?")) return;
    await supabase.storage.from("separacoes").remove(Object.values(l.stems ?? {}) as string[]);
    await supabase.from("separacoes").delete().eq("id", l.id); setAberta(null); carregar();
  }
  const campo = "w-full rounded-2xl border border-bege-200 bg-white px-4 py-3 text-base outline-none focus:border-laranja-500";

  return (
    <div className="space-y-4">
      <details className="rounded-2xl bg-bege-100 p-4 text-sm text-grafite-700">
        <summary className="cursor-pointer font-semibold">Como separar uma música de graça (no computador)</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Baixe o <b>Ultimate Vocal Remover (UVR5)</b>, programa gratuito e de código aberto.</li>
          <li>Abra a música e escolha um modelo <b>Demucs</b> (ele separa voz, bateria, baixo, guitarra, piano e outros). Para separar voz principal e backing, rode a faixa de voz num modelo <b>Karaoke</b>.</li>
          <li>Salve as faixas e envie aqui. Dê a cada arquivo o nome que quer ver (ex.: Voz, Bateria, Baixo).</li>
        </ol>
      </details>
      <div className="space-y-3 rounded-3xl border border-bege-200 p-4">
        <h2 className="font-semibold">Enviar faixas já separadas</h2>
        <input className={campo} placeholder="Nome da música *" value={nome} onChange={(e) => setNome(e.target.value)} />
        <label className="block cursor-pointer rounded-2xl bg-bege-100 py-3 text-center font-semibold">
          {arquivos.length ? `${arquivos.length} arquivo(s) escolhido(s)` : "Escolher as faixas (MP3, WAV...)"}
          <input type="file" accept="audio/*" multiple className="hidden" onChange={(e) => setArquivos(Array.from(e.target.files ?? []))} />
        </label>
        {!!arquivos.length && <ul className="text-sm text-grafite-500">{arquivos.map((f) => <li key={f.name}>• {f.name}</li>)}</ul>}
        <button disabled={enviando || !nome || !arquivos.length} onClick={enviar} className="w-full rounded-2xl bg-laranja-500 py-3.5 font-semibold text-white disabled:opacity-50">{enviando ? "Enviando…" : "Salvar faixas"}</button>
        {msg && <p className="text-sm text-laranja-700">{msg}</p>}
      </div>
      <ul className="space-y-3">
        {lista.map((l) => (
          <li key={l.id} className="rounded-3xl border border-bege-200">
            <button onClick={() => setAberta(aberta === l.id ? null : l.id)} className="block w-full p-4 text-left">
              <b className="block truncate">{l.nome}</b>
              <span className="text-sm text-grafite-500">{Object.keys(l.stems ?? {}).length} faixas · toque para ouvir</span>
            </button>
            {aberta === l.id && (<><Player linha={l} /><div className="px-4 pb-4"><button onClick={() => apagar(l)} className={`${btn} w-full bg-bege-100`}>Apagar</button></div></>)}
          </li>
        ))}
      </ul>
    </div>
  );
}
