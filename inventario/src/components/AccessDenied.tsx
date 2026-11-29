"use client";

import { ShieldAlert, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function AccessDenied({
  title = "Acceso Denegado",
  message = "No tienes permisos asignados por el Administrador para acceder a este apartado.",
}: {
  title?: string;
  message?: string;
}) {
  return (
    <main className="flex-1 p-8 flex items-center justify-center">
      <div className="max-w-md w-full bg-white border border-[#D9C2A3] rounded-3xl p-8 text-center shadow-lg">
        <div className="w-16 h-16 bg-red-50 border border-red-200 rounded-2xl flex items-center justify-center mx-auto mb-4 text-red-600">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold mb-2 text-[#292522]">{title}</h2>
        <p className="text-[#59321F]/80 text-sm mb-6 leading-relaxed">{message}</p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] font-semibold rounded-xl text-sm transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al Panel Principal
        </Link>
      </div>
    </main>
  );
}
