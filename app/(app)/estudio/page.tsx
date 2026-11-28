"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import EmBreve from "@/components/EmBreve";
import Separador from "@/components/Separador";

/* eslint-disable @typescript-eslint/no-explicit-any */
type T = { id: string; nome: string; buf: AudioBuffer | null; vol: number; mute: boolean; solo: boolean };
const NOMES = ["Voz principal", "Soprano", "Contralto", "Tenor", "Baixo", "Backing vocal"];
const novas = (): T[] => NOMES.map((nome, i) => ({ id: String(i), nome, buf: null, vol: 1, mute: false, solo: false }));
const ganho = (t: T, ts: T[]) => (ts.some((x) => x.solo) ? (t.solo ? t.vol : 0) : t.mute ? 0 : t.vol);

function wav(b: AudioBuffer) {
  const d = b.getChannelData(0), n = d.length, v = new DataView(new ArrayBuffer(44 + n * 2));
  const s = (o: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  s(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, d[i])); v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
  return new Blob([v], { type: "audio/wav" });
}

function Faixa({ t, w, pps }: { t: T; w: number; pps: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const g = c.getContext("2d")!; g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = "#FFF7ED"; g.fillRect(0, 0, c.width, c.height);
    if (t.buf) {
      const d = t.buf.getChannelData(0), spp = t.buf.sampleRate / pps, passo = Math.max(1, Math.floor(spp / 20));
      g.fillStyle = "#F97316";
      for (let x = 0; x < Math.min(c.width, t.buf.duration * pps); x++) {
        let m = 0; const ini = Math.floor(x * spp);
        for (let i = ini; i < ini + spp && i < d.length; i += passo) m = Math.max(m, Math.abs(d[i]));
        const h = Math.max(1, m * 52); g.fillRect(x, 28 - h / 2, 1, h);
      }
    }
    g.fillStyle = "#9CA3AF"; g.font = "11px sans-serif"; g.fillText(t.nome, 6, 12);
  }, [t.buf, t.nome, w, pps]);
  return <canvas ref={ref} width={Math.ceil(w)} height={56} className="block border-b border-bege-200" />;
}

function Mesa() {
  const { user } = useAuth();
  const [ts, setTs] = useState<T[]>(novas);
  const [gravando, setGravando] = useState<string | null>(null);
  const [tocando, setTocando] = useState(false);
  const [pos, setPos] = useState(0);
  const [zoom, setZoom] = useState(60);
  const [msg, setMsg] = useState("");
  const [salvos, setSalvos] = useState<any[]>([]);
  const tsRef = useRef(ts); tsRef.current = ts;
  const ctxRef = useRef<AudioContext | null>(null);
  const srcs = useRef<AudioBufferSourceNode[]>([]);
  const gains = useRef<Record<string, GainNode>>({});
  const raf = useRef(0);
  const rec = useRef<MediaRecorder | null>(null);

  const ctx = () => (ctxRef.current ??= new (window.AudioContext || (window as any).webkitAudioContext)());
  const upd = (id: string, p: Partial<T>) => setTs((a) => a.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const durTotal = Math.max(0, ...ts.map((t) => t.buf?.duration ?? 0));
  const dur = Math.max(10, durTotal), pps = Math.min(zoom, 8000 / dur), w = dur * pps;

  useEffect(() => { ts.forEach((t) => { const g = gains.current[t.id]; if (g) g.gain.value = ganho(t, ts); }); }, [ts]);

  function parar() {
    srcs.current.forEach((s) => { try { s.stop(); } catch {} });
    srcs.current = []; cancelAnimationFrame(raf.current); setTocando(false);
  }
  function tocar(exceto?: string) {
    parar(); const c = ctx(); c.resume();
    const t0 = c.currentTime + 0.1, fim = Math.max(...tsRef.current.map((t) => t.buf?.duration ?? 0), 0);
    tsRef.current.forEach((t) => {
      if (!t.buf || t.id === exceto) return;
      const s = c.createBufferSource(), g = c.createGain();
      g.gain.value = ganho(t, tsRef.current); s.buffer = t.buf; s.connect(g); g.connect(c.destination); s.start(t0);
      gains.current[t.id] = g; srcs.current.push(s);
    });
    setTocando(true);
    const passo = () => {
      const p = c.currentTime - t0; setPos(Math.max(0, p));
      if (p >= fim && rec.current?.state !== "recording") return parar();
      raf.current = requestAnimationFrame(passo);
    };
    passo();
  }

  async function gravar(id: string) {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined")
      return setMsg("Este navegador não permite gravação. Use o Chrome (Android) ou o Safari atualizado (iPhone).");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const mr = new MediaRecorder(stream), partes: Blob[] = [];
      mr.ondataavailable = (e) => partes.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((x) => x.stop()); parar(); setGravando(null);
        try { upd(id, { buf: await ctx().decodeAudioData(await new Blob(partes, { type: mr.mimeType }).arrayBuffer()) }); }
        catch { setMsg("Não foi possível ler a gravação. Tente de novo."); }
      };
      rec.current = mr; mr.start(); setGravando(id); setMsg(""); tocar(id);
    } catch { setMsg("Permita o uso do microfone nas configurações do navegador."); }
  }

  async function mixar() {
    if (!durTotal) { setMsg("Grave ao menos uma faixa."); return null; }
    const sr = 44100, oc = new OfflineAudioContext(1, Math.ceil(durTotal * sr), sr);
    ts.forEach((t) => {
      const gv = ganho(t, ts); if (!t.buf || !gv) return;
      const s = oc.createBufferSource(), g = oc.createGain(); g.gain.value = gv; s.buffer = t.buf; s.connect(g); g.connect(oc.destination); s.start(0);
    });
    return wav(await oc.startRendering());
  }
  async function baixar() {
    const b = await mixar(); if (!b) return;
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "despertai-mix.wav"; a.click();
  }
  const carregarSalvos = useCallback(async () => {
    const { data } = await supabase.from("gravacoes").select("*").order("criado_em", { ascending: false }).limit(10);
    setSalvos(data ?? []);
  }, []);
  useEffect(() => { carregarSalvos(); }, [carregarSalvos]);
  async function salvar() {
    const b = await mixar(); if (!b || !user) return;
    const caminho = `${user.id}/${Date.now()}.wav`;
    const up = await supabase.storage.from("gravacoes").upload(caminho, b, { contentType: "audio/wav" });
    if (up.error) return setMsg(up.error.message);
    const ins = await supabase.from("gravacoes").insert({ nome: "Mix " + new Date().toLocaleString("pt-BR"), caminho, autor: user.id });
    setMsg(ins.error ? ins.error.message : "Mixagem salva no ministério."); carregarSalvos();
  }
  async function ouvir(caminho: string) {
    const { data } = await supabase.storage.from("gravacoes").createSignedUrl(caminho, 3600);
    if (data) window.open(data.signedUrl, "_blank");
  }
  const btn = "rounded-xl px-3 py-2.5 text-sm font-semibold";

  return (
    <section className="space-y-4 p-5 pt-[calc(env(safe-area-inset-top)+1.5rem)]">
      <h1 className="text-2xl font-bold">Estúdio vocal</h1>
      <p className="text-sm text-grafite-500">Use fones de ouvido: ao gravar uma faixa, as outras tocam junto.</p>
      {msg && <p className="rounded-2xl bg-laranja-50 p-3 text-sm text-laranja-700">{msg}</p>}
      <div className="grid grid-cols-3 gap-2">
        <button onClick={() => (tocando ? parar() : tocar())} disabled={!!gravando || !durTotal} className={`${btn} bg-laranja-500 text-white disabled:opacity-40`}>{tocando ? "■ Parar" : "▶ Tocar"}</button>
        <button onClick={baixar} disabled={!durTotal} className={`${btn} bg-bege-100 disabled:opacity-40`}>⬇ WAV</button>
        <button onClick={salvar} disabled={!durTotal} className={`${btn} bg-bege-100 disabled:opacity-40`}>☁ Salvar</button>
      </div>
      <ul className="space-y-3">
        {ts.map((t) => (
          <li key={t.id} className="rounded-3xl border border-bege-200 p-3">
            <div className="flex items-center justify-between gap-2">
              <b>{t.nome}{t.buf && <span className="ml-2 text-xs font-normal text-grafite-400">{t.buf.duration.toFixed(1)}s</span>}</b>
              <span className="flex gap-1.5">
                {gravando === t.id
                  ? <button onClick={() => rec.current?.stop()} className={`${btn} bg-red-500 text-white`}>■ Parar</button>
                  : <button onClick={() => gravar(t.id)} disabled={!!gravando || tocando} className={`${btn} bg-laranja-500 text-white disabled:opacity-40`}>{t.buf ? "↺ Regravar" : "● Gravar"}</button>}
                <button onClick={() => upd(t.id, { mute: !t.mute })} className={`${btn} ${t.mute ? "bg-grafite-700 text-white" : "bg-bege-100"}`}>M</button>
                <button onClick={() => upd(t.id, { solo: !t.solo })} className={`${btn} ${t.solo ? "bg-laranja-600 text-white" : "bg-bege-100"}`}>S</button>
                {t.buf && <button onClick={() => upd(t.id, { buf: null })} className={`${btn} bg-bege-100`} aria-label="Limpar faixa">✕</button>}
              </span>
            </div>
            <input type="range" min={0} max={1.5} step={0.05} value={t.vol} onChange={(e) => upd(t.id, { vol: Number(e.target.value) })} className="mt-2 w-full accent-orange-500" aria-label={`Volume ${t.nome}`} />
          </li>
        ))}
      </ul>
      <div className="space-y-2">
        <div className="flex items-center gap-3"><span className="text-sm font-semibold">Zoom</span><input type="range" min={20} max={200} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-orange-500" /></div>
        <div className="overflow-x-auto rounded-2xl border border-bege-200">
          <div className="relative" style={{ width: w }}>
            {ts.map((t) => <Faixa key={t.id} t={t} w={w} pps={pps} />)}
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-laranja-600" style={{ left: pos * pps }} />
          </div>
        </div>
      </div>
      <div className="space-y-2 rounded-3xl border border-bege-200 p-4">
        <h2 className="font-semibold">Mixagens salvas</h2>
        {!salvos.length && <p className="text-grafite-500">Nenhuma ainda.</p>}
        {salvos.map((s) => <button key={s.id} onClick={() => ouvir(s.caminho)} className="block w-full rounded-xl bg-bege-100 p-3 text-left text-sm">▶ {s.nome}</button>)}
      </div>
    </section>
  );
}

function Abas() {
  const [aba, setAba] = useState<"gravar" | "separar">("gravar");
  const b = (a: "gravar" | "separar", t: string) => (
    <button onClick={() => setAba(a)} className={`flex-1 rounded-xl py-2.5 text-sm font-semibold ${aba === a ? "bg-laranja-500 text-white" : "bg-bege-100"}`}>{t}</button>
  );
  return (
    <>
      <div className="flex gap-2 px-5 pt-[calc(env(safe-area-inset-top)+1rem)]">{b("gravar", "Gravar vozes")}{b("separar", "Separar música (IA)")}</div>
      {aba === "gravar" ? <Mesa /> : <section className="p-5"><h1 className="mb-3 text-2xl font-bold">Separar música</h1><Separador /></section>}
    </>
  );
}

export default function Estudio() {
  const { perfil } = useAuth();
  if (!(perfil?.papel === "lider" || perfil?.estudio_autorizado))
    return <EmBreve titulo="Estúdio" fase="Acesso restrito" texto="O Estúdio é exclusivo do líder e de usuários autorizados por ele." />;
  return <Abas />;
}
