"use client";
import { motion } from "framer-motion";

export default function Onda({ barras = 24, className = "" }: { barras?: number; className?: string }) {
  return (
    <div className={`flex items-center gap-[3px] h-10 ${className}`} aria-hidden>
      {Array.from({ length: barras }).map((_, i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-white/70"
          animate={{ height: [6, 8 + ((i * 7) % 26), 6] }}
          transition={{ duration: 1.6 + (i % 5) * 0.2, repeat: Infinity, ease: "easeInOut", delay: i * 0.05 }}
        />
      ))}
    </div>
  );
}
