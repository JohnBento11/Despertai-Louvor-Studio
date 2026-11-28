"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import Onda from "@/components/Onda";

const campo = "w-full rounded-2xl border border-bege-200 bg-white px-4 py-3.5 text-base outline-none focus:border-laranja-500";

export default function Login() {
  const router = useRouter();
  const { user, carregando } = useAuth();
  const [criar, setCriar] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { if (!carregando && user) router.replace("/inicio"); }, [user, carregando, router]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setEnviando(true);
    const r = criar
      ? await supabase.auth.signUp({ email, password: senha, options: { data: { nome } } })
      : await supabase.auth.signInWithPassword({ email, password: senha });
    setEnviando(false);
    if (r.error) return setMsg(r.error.message);
    if (criar && !r.data.session) setMsg("Conta criada! Confirme o e-mail que enviamos e depois entre.");
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-laranja-50 to-white">
      <div className="bg-gradient-to-br from-laranja-400 to-laranja-600 px-6 pb-10 pt-[calc(env(safe-area-inset-top)+3rem)] rounded-b-[2.5rem]">
        <Onda barras={30} className="mb-4" />
        <h1 className="text-3xl font-extrabold leading-tight text-white">Despertai<br />Louvor Estúdio</h1>
        <p className="mt-2 text-laranja-100">Seu ministério de louvor na palma da mão.</p>
      </div>
      <motion.form onSubmit={enviar} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-md space-y-3 p-6">
        {criar && <input className={campo} placeholder="Seu nome" value={nome} onChange={(e) => setNome(e.target.value)} required />}
        <input className={campo} type="email" placeholder="E-mail" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className={campo} type="password" placeholder="Senha (mínimo 6 caracteres)" minLength={6} autoComplete={criar ? "new-password" : "current-password"} value={senha} onChange={(e) => setSenha(e.target.value)} required />
        <button disabled={enviando} className="w-full rounded-2xl bg-laranja-500 py-4 text-lg font-semibold text-white active:bg-laranja-600 disabled:opacity-60">
          {enviando ? "Aguarde…" : criar ? "Criar conta" : "Entrar"}
        </button>
        {msg && <p className="text-sm text-laranja-700">{msg}</p>}
        <button type="button" onClick={() => { setCriar(!criar); setMsg(""); }} className="w-full py-3 text-sm font-medium text-grafite-500">
          {criar ? "Já tenho conta" : "Primeiro acesso? Criar conta"}
        </button>
      </motion.form>
    </main>
  );
}
