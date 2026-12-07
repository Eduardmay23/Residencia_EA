"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package2,
  Layers,
  AlertTriangle,
  ClipboardList,
  PackageMinus,
  Wrench,
  ChevronRight,
} from "lucide-react";
import {
  getDashboardData,
  DashboardMetrics,
  ActivityItem,
} from "@/lib/services/dashboard";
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
  const [recentActivities, setRecentActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      setLoading(true);
      const configured = isSupabaseConfigured();

      if (configured) {
        const data = await getDashboardData();
        setMetrics(data.metrics);
        setRecentActivities(data.recentActivities);
      }
      setLoading(false);
    }

    loadStats();
  }, []);

  const stats = [
    {
      label: "Productos totales",
      value: loading ? "—" : metrics.totalProducts.toLocaleString(),
      subtitle: "Artículos en catálogo",
      href: "/dashboard/productos",
      icon: Package2,
      accent: "text-[#59321F]",
    },
    {
      label: "Productos por agotarse",
      value: loading ? "—" : metrics.lowStockAlerts.toLocaleString(),
      subtitle: "Con stock en 0 unidades",
      href: "/dashboard/productos",
      icon: AlertTriangle,
      accent: "text-red-700",
    },
    {
      label: "Consumo diario",
      value: loading ? "—" : metrics.dailyConsumption.toLocaleString(),
      subtitle: "Unidades registradas hoy",
      href: "/dashboard/prestamos",
      icon: PackageMinus,
      accent: "text-rose-700",
    },
    {
      label: "Préstamos activos",
      value: loading ? "—" : metrics.activeLoans.toLocaleString(),
      subtitle: "Equipos pendientes de entrega",
      href: "/dashboard/prestamos",
      icon: ClipboardList,
      accent: "text-[#A96F3F]",
    },
    {
      label: "Stock total",
      value: loading ? "—" : metrics.totalStock.toLocaleString(),
      subtitle: "Unidades disponibles",
      href: "/dashboard/productos",
      icon: Layers,
      accent: "text-emerald-700",
    },
    {
      label: "Herramientas",
      value: loading ? "—" : metrics.totalTools.toLocaleString(),
      subtitle: "Equipos registrados",
      href: "/dashboard/herramientas",
      icon: Wrench,
      accent: "text-[#59321F]",
    },
  ];

  const quickLinks = [
    {
      title: "Registrar o consultar productos",
      desc: "Altas, existencias y categorías",
      href: "/dashboard/productos",
    },
    {
      title: "Control de herramientas",
      desc: "Estado físico y disponibilidad",
      href: "/dashboard/herramientas",
    },
    {
      title: "Préstamos y salidas",
      desc: "Entregas, devoluciones con evidencia y consumo",
      href: "/dashboard/prestamos",
    },
    {
      title: "Reportes mensuales",
      desc: "Cortes por mes, auditoría y exportación PDF",
      href: "/dashboard/reportes",
    },
  ];

  return (
    <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="border-b border-[#D9C2A3] pb-4">
          <h1 className="text-xl sm:text-2xl font-bold text-[#292522] tracking-tight">
            Resumen General
          </h1>
          <p className="text-xs sm:text-sm text-[#59321F]/70 mt-0.5">
            Estado actual del almacén, préstamos pendientes y movimientos del día.
          </p>
        </header>

        {/* Indicadores 3x2 sobrios */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats.map((stat, i) => (
            <Link
              key={i}
              href={stat.href}
              className="bg-white border border-[#D9C2A3] rounded-lg p-5 hover:border-[#A96F3F] transition-colors group block"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#59321F]/75">
                  {stat.label}
                </span>
                <stat.icon className={`w-4 h-4 ${stat.accent}`} />
              </div>
              <div className="text-3xl font-bold text-[#292522] tabular-nums tracking-tight">
                {stat.value}
              </div>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#D9C2A3]/50">
                <span className="text-xs text-[#59321F]/65">{stat.subtitle}</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#A96F3F] opacity-60 group-hover:opacity-100 transition-opacity" />
              </div>
            </Link>
          ))}
        </section>

        {/* Actividad reciente + Accesos directos */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white border border-[#D9C2A3] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D9C2A3] bg-[#F8F3EB]/60 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#292522]">
                Actividad reciente
              </h2>
              <Link
                href="/dashboard/reportes"
                className="text-xs font-medium text-[#59321F] hover:text-[#A96F3F]"
              >
                Ver bitácora completa
              </Link>
            </div>
            <div className="divide-y divide-[#D9C2A3]/50">
              {loading ? (
                <div className="px-5 py-8 text-center text-xs text-[#59321F]/70">
                  Cargando actividad...
                </div>
              ) : recentActivities.length === 0 ? (
                <div className="px-5 py-8 text-center text-xs text-[#59321F]/70">
                  Sin movimientos recientes registrados.
                </div>
              ) : (
                recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="px-5 py-3 flex items-start justify-between gap-4 hover:bg-[#F8F3EB]/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#292522]">
                        {act.title}
                      </p>
                      <p className="text-xs text-[#59321F]/75 truncate mt-0.5">
                        {act.details}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#59321F]/60 whitespace-nowrap shrink-0">
                      {act.timeAgo}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-[#D9C2A3] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D9C2A3] bg-[#F8F3EB]/60">
              <h2 className="text-sm font-semibold text-[#292522]">
                Accesos directos
              </h2>
            </div>
            <div className="divide-y divide-[#D9C2A3]/50">
              {quickLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F8F3EB]/60 transition-colors group"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#292522] group-hover:text-[#59321F]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#59321F]/65 truncate mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#A96F3F] shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
