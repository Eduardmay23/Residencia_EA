"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package2,
  ArrowUpRight,
  Layers,
  AlertTriangle,
  ClipboardList,
  Database,
  AlertCircle,
  PackageMinus,
  Wrench,
} from "lucide-react";
import { getDashboardData, DashboardMetrics } from "@/lib/services/dashboard";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export default function Dashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalProducts: 0,
    lowStockAlerts: 0,
    dailyConsumption: 0,
    activeLoans: 0,
    totalStock: 0,
    totalTools: 0,
  });
  const [isDbConnected, setIsDbConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      setLoading(true);
      const configured = isSupabaseConfigured();
      setIsDbConnected(configured);

      if (configured) {
        const data = await getDashboardData();
        setMetrics(data.metrics);
      }
      setLoading(false);
    }

    loadStats();
  }, []);

  const stats = [
    {
      label: "Productos totales",
      value: loading ? "..." : metrics.totalProducts.toLocaleString(),
      subtitle: "Artículos registrados en catálogo",
      href: "/dashboard/productos",
      icon: Package2,
      color: "text-[#59321F]",
      bg: "bg-[#D9C2A3]/40",
    },
    {
      label: "Productos por agotarse",
      value: loading ? "..." : metrics.lowStockAlerts.toLocaleString(),
      subtitle: "Artículos sin existencias (stock en 0)",
      href: "/dashboard/productos",
      icon: AlertTriangle,
      color: "text-red-700",
      bg: "bg-red-100",
    },
    {
      label: "Consumo diario",
      value: loading ? "..." : metrics.dailyConsumption.toLocaleString(),
      subtitle: "Unidades consumidas el día de hoy",
      href: "/dashboard/prestamos",
      icon: PackageMinus,
      color: "text-rose-700",
      bg: "bg-rose-100",
    },
    {
      label: "Préstamos activos",
      value: loading ? "..." : metrics.activeLoans.toLocaleString(),
      subtitle: "Equipos actualmente en uso",
      href: "/dashboard/prestamos",
      icon: ClipboardList,
      color: "text-[#A96F3F]",
      bg: "bg-[#D9C2A3]/40",
    },
    {
      label: "Stock total",
      value: loading ? "..." : metrics.totalStock.toLocaleString(),
      subtitle: "Unidades disponibles en almacén",
      href: "/dashboard/productos",
      icon: Layers,
      color: "text-emerald-700",
      bg: "bg-emerald-100",
    },
    {
      label: "Herramientas",
      value: loading ? "..." : metrics.totalTools.toLocaleString(),
      subtitle: "Herramientas y equipos registrados",
      href: "/dashboard/herramientas",
      icon: Wrench,
      color: "text-[#59321F]",
      bg: "bg-[#D9C2A3]/50",
    },
  ];

  return (
    <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
      <header className="mb-6 md:mb-10">
        <div className="flex flex-wrap items-center gap-3 mb-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292522]">Bienvenido de nuevo</h1>
          {isDbConnected ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-300">
              <Database className="w-3 h-3" /> Supabase Activo
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#D9C2A3]/50 text-[#59321F] border border-[#A96F3F]/40">
              <AlertCircle className="w-3 h-3" /> Credenciales pendientes
            </span>
          )}
        </div>
        <p className="text-[#59321F]/80 text-sm">Resumen dinámico del inventario, consumos y herramientas.</p>
      </header>

      {/* Stats Grid 3x2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <Link
            key={i}
            href={stat.href}
            className="bg-white/95 border border-[#D9C2A3] rounded-3xl p-6 shadow-sm hover:border-[#A96F3F] hover:shadow-md transition-all group block"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-2xl ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-[#59321F] bg-[#D9C2A3]/40 group-hover:bg-[#59321F] group-hover:text-[#F8F3EB] transition-colors">
                <ArrowUpRight className="w-3 h-3" />
                En vivo
              </div>
            </div>
            <p className="text-[#59321F] text-sm font-semibold mb-1">{stat.label}</p>
            <h3 className="text-4xl font-bold text-[#292522] mb-1">{stat.value}</h3>
            <p className="text-xs text-[#59321F]/65">{stat.subtitle}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
