"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function Raiz() {
  const { user, carregando } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!carregando) router.replace(user ? "/inicio" : "/login");
  }, [user, carregando, router]);
  return <main className="min-h-screen grid place-items-center text-laranja-600">Carregando…</main>;
}
