"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const itens = [
  { href: "/inicio", rotulo: "Início", d: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/musicas", rotulo: "Músicas", d: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" },
  { href: "/estudio", rotulo: "Estúdio", d: "M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v4" },
  { href: "/escalas", rotulo: "Escalas", d: "M4 5h16v15H4zM4 10h16M9 3v4M15 3v4" },
  { href: "/perfil", rotulo: "Perfil", d: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" }
];

export default function NavInferior() {
  const rota = usePathname();
  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur border-t border-bege-200 pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto max-w-xl grid grid-cols-5">
        {itens.map((i) => {
          const ativo = rota.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} className="relative flex flex-col items-center gap-1 py-2.5 min-h-[56px]">
                {ativo && <motion.span layoutId="aba" className="absolute top-0 h-[3px] w-8 rounded-full bg-laranja-500" />}
                <svg viewBox="0 0 24 24" className={`h-6 w-6 fill-none stroke-2 ${ativo ? "stroke-laranja-600" : "stroke-grafite-400"}`} strokeLinecap="round" strokeLinejoin="round">
                  <path d={i.d} />
                </svg>
                <span className={`text-[11px] font-medium ${ativo ? "text-laranja-600" : "text-grafite-500"}`}>{i.rotulo}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
