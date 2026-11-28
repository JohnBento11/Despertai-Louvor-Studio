"use client";
import { useAuth } from "@/lib/auth";
import EmBreve from "@/components/EmBreve";

export default function Estudio() {
  const { perfil } = useAuth();
  const liberado = perfil?.papel === "lider" || perfil?.estudio_autorizado;
  if (!liberado) return <EmBreve titulo="Estúdio" fase="Acesso restrito" texto="O Estúdio é exclusivo do líder e de usuários autorizados por ele." />;
  return <EmBreve titulo="Estúdio" fase="Fase 3" texto="Gravação multipista de vozes (soprano, contralto, tenor, baixo e mais) chega na Fase 3. Seu acesso já está liberado." />;
}
