"use client";
import { motion } from "framer-motion";

export default function EmBreve({ titulo, fase, texto }: { titulo: string; fase: string; texto: string }) {
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="p-5">
      <h1 className="text-2xl font-bold text-grafite-900">{titulo}</h1>
      <div className="mt-5 rounded-3xl bg-bege-100 p-6">
        <span className="inline-block rounded-full bg-laranja-100 px-3 py-1 text-xs font-semibold text-laranja-700">{fase}</span>
        <p className="mt-3 text-grafite-700 leading-relaxed">{texto}</p>
      </div>
    </motion.section>
  );
}
