"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import NavInferior from "@/components/NavInferior";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, carregando } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!carregando && !user) router.replace("/login"); }, [user, carregando, router]);
  if (carregando || !user) return <main className="min-h-screen grid place-items-center text-laranja-600">Carregando…</main>;
  return (
    <div className="mx-auto max-w-xl min-h-screen pb-24">
      {children}
      <NavInferior />
    </div>
  );
}
