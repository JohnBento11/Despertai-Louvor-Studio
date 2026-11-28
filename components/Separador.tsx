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

const ORT = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
const LAME = "https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js";
const tick = () => new Promise((ok) => setTimeout(ok));

async function carregarLame(): Promise<any> {
  const w = window as any;
  if (w.lamejs) return w.lamejs;
  await new Promise<void>((ok, erro) => {
    const s = document.createElement("script"); s.src = LAME; s.onload = () => ok(); s.onerror = () => erro(new Error("Não foi possível carregar o conversor de MP3"));
    document.head.appendChild(s);
  });
  return w.lamejs;
}
async function paraMp3(lame: any, l: Float32Array, r: Float32Array) {
  const enc = new lame.Mp3Encoder(2, 44100, 128), conv = (f: Float32Array) => { const o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) o[i] = Math.round(Math.max(-1, Math.min(1, f[i])) * 32767); return o; };
  const L = conv(l), R = conv(r), partes: any[] = [], passo = 1152 * 40;
  for (let i = 0; i < L.length; i += passo) { const b = enc.encodeBuffer(L.subarray(i, i + passo), R.subarray(i, i + passo)); if (b.length) partes.push(b); await tick(); }
  partes.push(enc.flush());
  return new Blob(partes, { type: "audio/mpeg" });
}

export default function Separador() {
  const { user } = useAuth();
  const [lista, setLista] = useState<any[]>([]);
  const [aberta, setAberta] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [etapa, setEtapa] = useState("");
  const [pct, setPct] = useState(0);
  const ocupado = !!etapa;
  const proc = useRef<any>(null);

  const carregar = useCallback(async () => {
    const { data } = await supabase.from("separacoes").select("*").order("criado_em", { ascending: false }).limit(10);
    setLista(data ?? []);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  async function separar(f: File) {
    if (!user) return;
    setMsg("");
    try {
      setEtapa("Preparando"); setPct(0);
      const ort: any = await import(/* webpackIgnore: true */ ORT + "ort.webgpu.min.mjs");
      ort.env.wasm.wasmPaths = ORT;
      ort.env.wasm.numThreads = window.crossOriginIsolated ? navigator.hardwareConcurrency || 4 : 1;
      if (!proc.current) {
        const { DemucsProcessor, CONSTANTS } = await import("demucs-web");
        const p = new DemucsProcessor({
          ort,
          sessionOptions: { enableCpuMemArena: false, enableMemPattern: false },
          onDownloadProgress: (a: number, b: number) => { setEtapa("Baixando o modelo de IA (só na primeira vez)"); setPct(a / b); },
          onProgress: (i: { progress: number }) => { setEtapa("Separando com IA"); setPct(i.progress); }
        });
        setEtapa("Baixando o modelo de IA (só na primeira vez)");
        await p.loadModel(CONSTANTS.DEFAULT_MODEL_URL);
        proc.current = p;
      }
      setEtapa("Lendo a música"); setPct(0);
      const ac = new AudioContext({ sampleRate: 44100 });
      const buf = await ac.decodeAudioData(await f.arrayBuffer());
      const l = buf.getChannelData(0), r = buf.numberOfChannels > 1 ? buf.getChannelData(1) : l;
      setEtapa("Separando com IA");
      const res = await proc.current.separate(l, r);
      const lame = await carregarLame(), pasta = `${user.id}/${Date.now()}`, stems: Record<string, string> = {};
      const nomes = Object.keys(res).filter((k) => res[k]?.left);
      for (let i = 0; i < nomes.length; i++) {
        const n = nomes[i];
        setEtapa(`Convertendo e salvando: ${NOMES[n] ?? n}`); setPct(i / nomes.length);
        const mp3 = await paraMp3(lame, res[n].left, res[n].right);
        const up = await supabase.storage.from("separacoes").upload(`${pasta}/${n}.mp3`, mp3, { contentType: "audio/mpeg" });
        if (up.error) throw new Error(up.error.message);
        stems[n] = `${pasta}/${n}.mp3`;
      }
      const ins = await supabase.from("separacoes").insert({ nome: f.name, stems, autor: user.id, status: "concluido" });
      if (ins.error) throw new Error(ins.error.message);
      setMsg("Pronto! Toque na música abaixo para ouvir as faixas."); carregar();
    } catch (e: any) {
      setMsg("Erro: " + (e?.message ?? e) + ". Se estiver no celular, tente num notebook ou computador.");
    } finally { setEtapa(""); setPct(0); }
  }
  async function apagar(l: any) {
    if (!confirm("Apagar esta separação?")) return;
    await supabase.storage.from("separacoes").remove(Object.values(l.stems ?? {}) as string[]);
    await supabase.from("separacoes").delete().eq("id", l.id); setAberta(null); carregar();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-grafite-500">100% gratuito: a IA roda no seu próprio aparelho (nada é enviado a serviços pagos). Separa em <b>voz, bateria, baixo e outros</b>. Funciona melhor em notebook/computador. Mantenha a tela ligada até terminar.</p>
      <label className={`block cursor-pointer rounded-2xl bg-laranja-500 py-4 text-center font-semibold text-white ${ocupado ? "opacity-50" : ""}`}>
        {ocupado ? "Processando…" : "+ Escolher música para separar"}
        <input type="file" accept="audio/*" className="hidden" disabled={ocupado} onChange={(e) => e.target.files?.[0] && separar(e.target.files[0])} />
      </label>
      {ocupado && (
        <div className="rounded-2xl bg-bege-100 p-4">
          <p className="text-sm font-semibold">{etapa}</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-laranja-500 transition-all" style={{ width: `${Math.round(pct * 100)}%` }} /></div>
        </div>
      )}
      {msg && <p className="rounded-2xl bg-laranja-50 p-3 text-sm text-laranja-700">{msg}</p>}
      <ul className="space-y-3">
        {lista.map((l) => (
          <li key={l.id} className="rounded-3xl border border-bege-200">
            <button onClick={() => setAberta(aberta === l.id ? null : l.id)} className="block w-full p-4 text-left">
              <b className="block truncate">{l.nome}</b>
              <span className="text-sm text-grafite-500">{Object.keys(l.stems ?? {}).length} faixas · toque para ouvir</span>
            </button>
            {aberta === l.id && (<><Player linha={l} /><div className="px-4 pb-4"><button onClick={() => apagar(l)} className={`${btn} w-full bg-bege-100`}>Apagar separação</button></div></>)}
          </li>
        ))}
      </ul>
    </div>
  );
}
