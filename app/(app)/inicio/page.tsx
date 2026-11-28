"use client";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import Onda from "@/components/Onda";
import PainelLider from "@/components/PainelLider";

type Culto = { id: string; data: string; titulo: string };
type Escala = { id: string; funcao: string; presenca: "pendente" | "confirmado" | "ausente" };
type Aviso = { id: string; texto: string; criado_em: string };

const fmt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
const entrada = (i: number) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.08 } });

export default function Inicio() {
  const { user, perfil } = useAuth();
  const [culto, setCulto] = useState<Culto | null>(null);
  const [escala, setEscala] = useState<Escala | null>(null);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [reps, setReps] = useState<any[]>([]);

  const carregar = useCallback(async () => {
    const hoje = new Date().toISOString().slice(0, 10);
    const { data: c } = await supabase.from("cultos").select("*").gte("data", hoje).order("data").limit(1).maybeSingle();
    setCulto(c as Culto | null);
    if (c && user) {
      const { data: e } = await supabase.from("escalas").select("*").eq("culto_id", c.id).eq("user_id", user.id).maybeSingle();
      setEscala(e as Escala | null);
    } else setEscala(null);
    if (c) { const { data: r } = await supabase.from("repertorio").select("id,musicas(nome,tom)").eq("culto_id", c.id).order("ordem"); setReps(r ?? []); } else setReps([]);
    const { data: a } = await supabase.from("avisos").select("*").order("criado_em", { ascending: false }).limit(3);
    setAvisos((a ?? []) as Aviso[]);
  }, [user]);
  useEffect(() => { carregar(); }, [carregar]);

  async function responder(v: "confirmado" | "ausente") {
    if (!escala) return;
    await supabase.from("escalas").update({ presenca: v }).eq("id", escala.id);
    carregar();
  }

  const primeiro = (perfil?.nome || user?.email || "").split(/[ @]/)[0];

  return (
    <div className="space-y-4">
      <motion.header {...entrada(0)} className="bg-gradient-to-br from-laranja-400 to-laranja-600 px-5 pb-6 pt-[calc(env(safe-area-inset-top)+2rem)] rounded-b-[2rem] text-white">
        <p className="text-laranja-100">Paz do Senhor,</p>
        <h1 className="text-3xl font-extrabold">{primeiro}!</h1>
        <Onda className="mt-4" barras={28} />
      </motion.header>

      <div className="space-y-4 px-5">
        <motion.section {...entrada(1)} className="rounded-3xl bg-bege-100 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-laranja-700">Próximo culto</p>
          {culto ? (
            <>
              <h2 className="mt-1 text-xl font-bold">{culto.titulo}</h2>
              <p className="capitalize text-grafite-500">{fmt(culto.data)}</p>
            </>
          ) : <p className="mt-1 text-grafite-500">Nenhum culto agendado ainda.</p>}
        </motion.section>

        {culto && (
          <motion.section {...entrada(2)} className="rounded-3xl border border-bege-200 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-laranja-700">Sua escala</p>
            {escala ? (
              <>
                <p className="mt-1 text-lg font-semibold">{escala.funcao}</p>
                <p className="text-sm text-grafite-500">Presença: {escala.presenca}</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button onClick={() => responder("confirmado")} className="rounded-2xl bg-laranja-500 py-3.5 font-semibold text-white active:bg-laranja-600">Confirmar</button>
                  <button onClick={() => responder("ausente")} className="rounded-2xl bg-bege-100 py-3.5 font-semibold text-grafite-700 active:bg-bege-200">Não poderei</button>
                </div>
              </>
            ) : <p className="mt-1 text-grafite-500">Você não está escalado neste culto.</p>}
          </motion.section>
        )}

        <motion.section {...entrada(3)} className="rounded-3xl border border-bege-200 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-laranja-700">Últimos avisos</p>
          {avisos.length ? (
            <ul className="mt-2 space-y-3">
              {avisos.map((a) => (
                <li key={a.id} className="border-l-4 border-laranja-400 pl-3">
                  <p>{a.texto}</p>
                  <p className="text-xs text-grafite-400">{new Date(a.criado_em).toLocaleDateString("pt-BR")}</p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-grafite-500">Sem avisos por enquanto.</p>}
        </motion.section>

        <motion.section {...entrada(3)} className="rounded-3xl border border-bege-200 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-laranja-700">Músicas da semana</p>
          {reps.length ? <ol className="mt-2 list-decimal space-y-1 pl-5">{reps.map((r) => <li key={r.id}><b>{r.musicas?.nome}</b> <span className="text-grafite-500">{r.musicas?.tom}</span></li>)}</ol> : <p className="mt-1 text-grafite-500">Repertório ainda não definido.</p>}
        </motion.section>

        {perfil?.papel === "lider" && <PainelLider aoSalvar={carregar} />}
      </div>
    </div>
  );
}
