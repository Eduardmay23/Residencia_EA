"use client";

import { useEffect, useState } from "react";
import { Package2, ArrowUpRight, Layers, AlertTriangle, ClipboardList, Database, AlertCircle } from "lucide-react";
import { getDashboardData, DashboardMetrics } from "@/lib/services/dashboard";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export default function Dashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalProducts: 0,
    totalStock: 0,
    lowStockAlerts: 0,
    activeLoans: 0,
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
      label: "Productos Totales",
      value: loading ? "..." : metrics.totalProducts.toLocaleString(),
      icon: Package2,
      color: "text-[#59321F]",
      bg: "bg-[#D9C2A3]/40",
    },
    {
      label: "Stock Total",
      value: loading ? "..." : metrics.totalStock.toLocaleString(),
      icon: Layers,
      color: "text-emerald-700",
      bg: "bg-emerald-100",
    },
    {
      label: "Alertas de Stock",
      value: loading ? "..." : metrics.lowStockAlerts.toLocaleString(),
      icon: AlertTriangle,
      color: "text-red-700",
      bg: "bg-red-100",
    },
    {
      label: "Préstamos Activos",
      value: loading ? "..." : metrics.activeLoans.toLocaleString(),
      icon: ClipboardList,
      color: "text-[#A96F3F]",
      bg: "bg-[#D9C2A3]/40",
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
        <p className="text-[#59321F]/80 text-sm">Resumen dinámico del inventario y existencias.</p>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="bg-white/90 border border-[#D9C2A3] rounded-3xl p-6 shadow-sm hover:border-[#A96F3F] transition-all"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-2xl ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-[#59321F] bg-[#D9C2A3]/40">
                <ArrowUpRight className="w-3 h-3" />
                En vivo
              </div>
            </div>
            <p className="text-[#59321F]/80 text-sm mb-1">{stat.label}</p>
            <h3 className="text-3xl font-bold text-[#292522]">{stat.value}</h3>
          </div>
        ))}
      </div>
    </main>
  );
}
