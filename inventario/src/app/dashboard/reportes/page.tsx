"use client";

import { useState, useEffect } from "react";
import {
  BarChart3,
  PieChart,
  Activity,
  Download,
  Calendar,
  Database,
  AlertCircle,
  Loader2,
  Layers,
  Filter,
  CheckCircle2,
  Package2,
  Trash2,
  ShieldAlert,
  User,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import {
  getAvailableMonths,
  getMonthlyCategoryReport,
  deleteReportMovement,
  MonthlyAnalysisReport,
  MovementReportItem,
  ReportScope,
} from "@/lib/services/reports";
import { ItemCondition } from "@/types";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";
import AccessDenied from "@/components/AccessDenied";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

export default function Reportes() {
  const { isAdmin, canAccess, canDelete, loading: authLoading } = useAuth();
  const [movementToDelete, setMovementToDelete] = useState<MovementReportItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const monthOptions = getAvailableMonths(12);
  const [selectedScope, setSelectedScope] = useState<ReportScope>("product");
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(monthOptions[0].key);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [distributionMode, setDistributionMode] = useState<"stock" | "exits">("stock");
  const [selectedAuditUser, setSelectedAuditUser] = useState<string>("all");
  const [selectedAuditType, setSelectedAuditType] = useState<string>("all");

  const [loading, setLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(false);
  const [reportData, setReportData] = useState<MonthlyAnalysisReport | null>(null);

  const handleScopeChange = (nextScope: ReportScope) => {
    if (nextScope === selectedScope) return;
    setSelectedScope(nextScope);
    setSelectedCategory("all");
  };

  useEffect(() => {
    async function loadReport() {
      setLoading(true);
      const configured = isSupabaseConfigured();
      setIsDbConnected(configured);

      try {
        const data = await getMonthlyCategoryReport(
          selectedMonthKey,
          selectedCategory,
          selectedScope
        );
        setReportData(data);
      } catch (err) {
        console.error("Error al cargar reporte:", err);
      } finally {
        setLoading(false);
      }
    }

    loadReport();
  }, [selectedMonthKey, selectedCategory, selectedScope, reloadKey]);

  const scopeLabels: Record<ReportScope, { title: string; nounPlural: string; nounSingular: string }> = {
    product: { title: "Productos", nounPlural: "productos", nounSingular: "Producto" },
    tool: { title: "Herramientas", nounPlural: "herramientas", nounSingular: "Herramienta" },
    all: { title: "General (Todo)", nounPlural: "artículos", nounSingular: "Artículo" },
  };
  const activeScopeMeta = scopeLabels[selectedScope];

  const getConditionStyle = (condition: ItemCondition) => {
    switch (condition) {
      case "nuevo":
        return { label: "Nuevo", cls: "bg-emerald-50 text-emerald-800 border-emerald-200", bar: "bg-emerald-600" };
      case "bueno":
        return { label: "Bueno", cls: "bg-sky-50 text-sky-800 border-sky-200", bar: "bg-sky-600" };
      case "regular":
        return { label: "Regular", cls: "bg-amber-50 text-amber-800 border-amber-200", bar: "bg-amber-500" };
      case "mantenimiento":
        return { label: "En mantenimiento", cls: "bg-orange-50 text-orange-800 border-orange-200", bar: "bg-orange-500" };
      case "danado":
        return { label: "Dañado", cls: "bg-red-50 text-red-700 border-red-200", bar: "bg-red-600" };
    }
  };

  const handleConfirmDeleteMovement = async () => {
    if (!movementToDelete || !canDelete) return;
    setIsDeleting(true);
    try {
      if (isDbConnected) {
        await deleteReportMovement(movementToDelete.id, movementToDelete.type);
      }
      setMovementToDelete(null);
      // Recalcular el reporte completo (stock histórico y totales)
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "No se pudo eliminar el movimiento";
      alert("Error: " + msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportPDF = () => {
    if (!reportData) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const scopeTitle =
      selectedScope === "product"
        ? "Solo Productos"
        : selectedScope === "tool"
        ? "Solo Herramientas"
        : "General (Productos y Herramientas)";

    const categoryTitle =
      selectedCategory === "all"
        ? "Todas las Categorías"
        : `Categoría: ${selectedCategory}`;

    const conditionSectionHtml =
      selectedScope === "tool"
        ? `
          <h2 class="text-lg font-bold mb-3 border-b pb-2">Estado Físico de Herramientas</h2>
          <div class="grid grid-cols-5 gap-3 mb-8">
            ${reportData.conditionSummary
              .map(
                (c) => `
              <div class="p-3 bg-zinc-50 border border-zinc-200 rounded-xl text-center">
                <p class="text-[11px] font-bold text-zinc-500 uppercase">${c.label}</p>
                <p class="text-xl font-bold text-zinc-900 mt-1">${c.itemsCount}</p>
                <p class="text-[11px] text-zinc-500">${c.stockInMonth} u. (${c.percentage}%)</p>
              </div>
            `
              )
              .join("")}
          </div>
        `
        : "";

    const html = `
      <html>
        <head>
          <title>Reporte de Inventario (${scopeTitle}) - ${reportData.selectedMonth.label}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @media print {
               @page { margin: 1cm; size: landscape; }
               body { padding: 1cm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body class="bg-white text-black p-8 font-sans">
          <div class="border-b-2 border-zinc-200 pb-6 mb-8 flex justify-between items-end">
            <div>
              <h1 class="text-3xl font-bold uppercase text-zinc-800">Reporte Analítico de Inventario</h1>
              <p class="text-zinc-600 mt-1 font-medium">
                Apartado: <strong>${scopeTitle}</strong> | Período: <strong>${reportData.selectedMonth.label}</strong> | Enfoque: <strong>${categoryTitle}</strong>
              </p>
              <p class="text-zinc-400 text-xs mt-0.5">Fecha de emisión: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
            </div>
            <div class="text-right">
              <p class="font-bold text-2xl text-zinc-900">DECD</p>
              <p class="text-zinc-500 text-sm">Control Interno y Auditoría</p>
            </div>
          </div>

          <!-- Métricas Clave del Periodo -->
          <div class="grid grid-cols-4 gap-4 mb-8">
            <div class="p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
              <p class="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Stock en el Período</p>
              <p class="text-2xl font-bold text-zinc-900">${reportData.metrics.totalStockInMonth}</p>
            </div>
            <div class="p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
              <p class="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Total de Salidas</p>
              <p class="text-2xl font-bold text-rose-600">${reportData.metrics.totalExitsInMonth}</p>
            </div>
            <div class="p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
              <p class="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Préstamos Registrados</p>
              <p class="text-2xl font-bold text-purple-600">${reportData.metrics.totalLoansInMonth}</p>
            </div>
            <div class="p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
              <p class="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-1">Consumo Interno</p>
              <p class="text-2xl font-bold text-amber-600">${reportData.metrics.totalConsumptionInMonth}</p>
            </div>
          </div>

          ${conditionSectionHtml}

          <!-- Desglose según filtro -->
          ${
            selectedCategory === "all"
              ? `
            <h2 class="text-lg font-bold mb-3 border-b pb-2">1. Resumen Consolidado por Categorías</h2>
            <table class="w-full text-sm text-left border border-zinc-200 mb-8">
              <thead class="bg-zinc-100 text-zinc-700 text-xs font-bold uppercase">
                <tr>
                  <th class="p-3 border-b">Categoría</th>
                  <th class="p-3 border-b text-center">Variedad de ${activeScopeMeta.title}</th>
                  <th class="p-3 border-b text-center">Stock del Período</th>
                  <th class="p-3 border-b text-center">Salidas (Mes)</th>
                  <th class="p-3 border-b text-right">% del Inventario</th>
                </tr>
              </thead>
              <tbody>
                ${reportData.categoriesSummary
                  .map(
                    (c) => `
                  <tr class="border-b border-zinc-100">
                    <td class="p-3 font-semibold">${c.name}</td>
                    <td class="p-3 text-center">${c.productsCount}</td>
                    <td class="p-3 text-center font-bold text-zinc-900">${c.stockInMonth}</td>
                    <td class="p-3 text-center text-rose-600 font-bold">${c.exitsInMonth}</td>
                    <td class="p-3 text-right font-medium">${c.percentage}%</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          `
              : `
            <h2 class="text-lg font-bold mb-3 border-b pb-2">1. Detalle de ${activeScopeMeta.title} en la Categoría: ${selectedCategory}</h2>
            <table class="w-full text-sm text-left border border-zinc-200 mb-8">
              <thead class="bg-zinc-100 text-zinc-700 text-xs font-bold uppercase">
                <tr>
                  <th class="p-3 border-b">${activeScopeMeta.nounSingular}</th>
                  <th class="p-3 border-b">Código (SKU)</th>
                  ${selectedScope === "tool" ? '<th class="p-3 border-b text-center">Estado Físico</th>' : ""}
                  <th class="p-3 border-b text-center">Stock del Mes</th>
                  <th class="p-3 border-b text-center">Préstamos</th>
                  <th class="p-3 border-b text-center">Consumos</th>
                </tr>
              </thead>
              <tbody>
                ${reportData.products
                  .map(
                    (p) => `
                  <tr class="border-b border-zinc-100">
                    <td class="p-3 font-semibold">${p.name}</td>
                    <td class="p-3 font-mono text-zinc-600">${p.sku}</td>
                    ${selectedScope === "tool" ? `<td class="p-3 text-center">${getConditionStyle(p.condition).label}</td>` : ""}
                    <td class="p-3 text-center font-bold text-zinc-900">${p.stock}</td>
                    <td class="p-3 text-center text-purple-600">${p.loansInMonth}</td>
                    <td class="p-3 text-center text-amber-600">${p.consumptionInMonth}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          `
          }

          <!-- Registro de Movimientos del Período -->
          <h2 class="text-lg font-bold mb-3 border-b pb-2">2. Bitácora de Movimientos del Período</h2>
          <table class="w-full text-sm text-left border border-zinc-200 mb-8">
            <thead class="bg-zinc-100 text-zinc-700 text-xs font-bold uppercase">
              <tr>
                <th class="p-3 border-b">Fecha</th>
                <th class="p-3 border-b">Artículo / SKU</th>
                <th class="p-3 border-b">Categoría</th>
                <th class="p-3 border-b">Tipo</th>
                <th class="p-3 border-b text-center">Cant.</th>
                <th class="p-3 border-b">Responsable</th>
                <th class="p-3 border-b">Detalle</th>
              </tr>
            </thead>
            <tbody>
              ${
                reportData.movements.length === 0
                  ? `
                <tr>
                  <td colspan="7" class="p-4 text-center text-zinc-400">No se registraron movimientos en este período.</td>
                </tr>
              `
                  : reportData.movements
                      .map(
                        (m) => `
                <tr class="border-b border-zinc-100">
                  <td class="p-3 text-zinc-600">${m.date}</td>
                  <td class="p-3 font-semibold">${m.productName} <span class="text-xs text-zinc-500">(${m.sku})</span></td>
                  <td class="p-3">${m.category}</td>
                  <td class="p-3 uppercase text-xs font-bold ${
                    m.type === "loan"
                      ? "text-purple-600"
                      : m.type === "consumption"
                      ? "text-rose-600"
                      : "text-emerald-600"
                  }">${m.type === "loan" ? "Préstamo" : m.type === "consumption" ? "Consumo" : "Ingreso"}</td>
                  <td class="p-3 text-center font-bold">${m.quantity}</td>
                  <td class="p-3 font-medium">${m.user}</td>
                  <td class="p-3 text-xs text-zinc-600">${m.reason}</td>
                </tr>
              `
                      )
                      .join("")
              }
            </tbody>
          </table>

          <div class="mt-16 pt-10 border-t grid grid-cols-2 gap-12 text-center text-xs text-zinc-600">
            <div>
              <div class="border-b border-zinc-400 w-48 mx-auto mb-2"></div>
              <p class="font-bold uppercase">Elaborado por (Encargado)</p>
            </div>
            <div>
              <div class="border-b border-zinc-400 w-48 mx-auto mb-2"></div>
              <p class="font-bold uppercase">Supervisado por (Administración)</p>
            </div>
          </div>

          <script>
            window.onafterprint = () => window.close();
            setTimeout(() => {
              window.print();
            }, 800);
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  if (!authLoading && !isAdmin && !canAccess("reports")) {
    return (
      <AccessDenied
        title="Acceso Restringido a Reportes"
        message="El Administrador no te ha otorgado permisos para consultar auditorías o reportes del inventario."
      />
    );
  }

  const currentMonthOption =
    monthOptions.find((m) => m.key === selectedMonthKey) || monthOptions[0];

  return (
    <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
      {/* Encabezado */}
      <header className="flex flex-col lg:flex-row lg:justify-between lg:items-end gap-4 mb-6 md:mb-8">
        <div>
          <div className="flex items-center gap-2 text-sm text-[#59321F]/70 mb-2">
            <Link href="/dashboard" className="hover:text-[#59321F] transition-colors">
              Dashboard
            </Link>
            <span>/</span>
            <span className="text-[#292522] font-medium">Reportes Mensuales y Análisis</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#292522]">Reportes por Mes y Categoría</h1>
            {isDbConnected ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-300">
                <Database className="w-3 h-3" /> Supabase Conectado
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#D9C2A3]/50 text-[#59321F] border border-[#A96F3F]/40">
                <AlertCircle className="w-3 h-3" /> Modo Demo
              </span>
            )}
          </div>
          <p className="text-[#59321F]/80 mt-1">
            Consulta el histórico de existencias de cualquier mes y filtra por categoría específica o consolidado general.
          </p>
        </div>

        {/* Filtros de Selección y Botón Exportar */}
        <div className="flex flex-wrap items-center gap-3 bg-white/90 border border-[#D9C2A3] p-2 rounded-2xl shadow-sm">
          {/* Selector de Mes */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#F8F3EB] border border-[#D9C2A3] rounded-xl">
            <Calendar className="w-4 h-4 text-[#A96F3F]" />
            <select
              value={selectedMonthKey}
              onChange={(e) => setSelectedMonthKey(e.target.value)}
              className="bg-transparent text-sm text-[#292522] focus:outline-none cursor-pointer font-medium"
            >
              {monthOptions.map((opt) => (
                <option key={opt.key} value={opt.key} className="bg-[#F8F3EB] text-[#292522]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Selector de Categoría */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#F8F3EB] border border-[#D9C2A3] rounded-xl">
            <Filter className="w-4 h-4 text-[#59321F]" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent text-sm text-[#292522] focus:outline-none cursor-pointer font-medium"
            >
              <option value="all" className="bg-[#F8F3EB] text-[#292522]">
                Todas las Categorías (General)
              </option>
              {reportData?.availableCategories.map((cat) => (
                <option key={cat} value={cat} className="bg-[#F8F3EB] text-[#292522]">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Botón Exportar */}
          <button
            onClick={handleExportPDF}
            disabled={loading || !reportData}
            className="flex items-center gap-2 px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-xl text-sm font-semibold transition-all shadow-md disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exportar Reporte
          </button>
        </div>
      </header>

      {/* Selector de Apartado: Productos / Herramientas / General */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <div className="inline-flex flex-wrap p-1.5 rounded-2xl bg-white/95 border border-[#D9C2A3] shadow-sm gap-1">
          <button
            type="button"
            onClick={() => handleScopeChange("product")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              selectedScope === "product"
                ? "bg-[#59321F] text-[#F8F3EB] shadow-sm"
                : "text-[#59321F]/80 hover:bg-[#F8F3EB] hover:text-[#292522]"
            }`}
          >
            <Package2 className="w-4 h-4" />
            Productos
          </button>
          <button
            type="button"
            onClick={() => handleScopeChange("tool")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              selectedScope === "tool"
                ? "bg-[#59321F] text-[#F8F3EB] shadow-sm"
                : "text-[#59321F]/80 hover:bg-[#F8F3EB] hover:text-[#292522]"
            }`}
          >
            <Wrench className="w-4 h-4" />
            Herramientas
          </button>
          <button
            type="button"
            onClick={() => handleScopeChange("all")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              selectedScope === "all"
                ? "bg-[#A96F3F] text-[#F8F3EB] shadow-sm"
                : "text-[#59321F]/80 hover:bg-[#F8F3EB] hover:text-[#292522]"
            }`}
          >
            <Layers className="w-4 h-4" />
            General (Todo)
          </button>
        </div>
      </div>

      {/* Banner Informativo del Período y Categoría Seleccionada */}
      <div className="bg-gradient-to-r from-[#D9C2A3]/45 via-[#F8F3EB] to-white border border-[#D9C2A3] rounded-2xl p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A96F3F] mb-1">
            <CheckCircle2 className="w-4 h-4" />
            Análisis Retrospectivo y Comparativo · {activeScopeMeta.title}
          </div>
          <h2 className="text-2xl font-bold text-[#292522]">
            {selectedCategory === "all" ? (
              <span>Reporte de {activeScopeMeta.title}: Todas las Categorías</span>
            ) : (
              <span>
                {activeScopeMeta.title} — <span className="text-[#59321F]">{selectedCategory}</span>
              </span>
            )}
          </h2>
          <p className="text-[#59321F]/80 text-sm mt-0.5">
            Período seleccionado: <strong className="text-[#292522]">{currentMonthOption.label}</strong>
          </p>
        </div>

        {selectedCategory !== "all" && (
          <button
            onClick={() => setSelectedCategory("all")}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#D9C2A3]/30 border border-[#D9C2A3] text-xs font-medium text-[#59321F] transition-colors cursor-pointer"
          >
            Restablecer a Todas las Categorías
          </button>
        )}
      </div>

      {/* Resumen por Estado Físico (visible en pestaña de Herramientas) */}
      {selectedScope === "tool" && !loading && reportData && (
        <div className="bg-white/95 border border-[#D9C2A3] rounded-2xl p-6 mb-8 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-[#D9C2A3]/40 border border-[#D9C2A3] flex items-center justify-center text-[#59321F]">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#292522]">Estado Físico de Herramientas</h2>
              <p className="text-xs text-[#59321F]/70">
                Distribución actual por condición física {selectedCategory === "all" ? "en todo el módulo" : `en ${selectedCategory}`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {reportData.conditionSummary.map((item) => {
              const style = getConditionStyle(item.condition);
              return (
                <div
                  key={item.condition}
                  className="p-3.5 rounded-xl bg-[#F8F3EB]/80 border border-[#D9C2A3]/70 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${style.cls}`}>
                      {item.label}
                    </span>
                    <span className="text-xs font-mono font-semibold text-[#59321F]/80">
                      {item.percentage}%
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-[#292522]">{item.itemsCount}</span>
                    <span className="text-xs text-[#59321F]/70">{item.stockInMonth} u.</span>
                  </div>
                  <div className="w-full bg-[#D9C2A3]/40 rounded-full h-1.5 mt-2 overflow-hidden">
                    <div
                      className={`h-full ${style.bar} rounded-full transition-all duration-500`}
                      style={{ width: `${item.percentage === 0 ? 0 : Math.max(4, item.percentage)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Contenido Principal según Filtro */}
      {selectedCategory === "all" ? (
        /* VISTA GENERAL: Consolidado de Todas las Categorías */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Gráfico de Distribución de Stock / Salidas por Categoría */}
          <div className="bg-white/95 border border-[#D9C2A3] rounded-2xl p-6 lg:col-span-2 flex flex-col shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#D9C2A3]/40 border border-[#D9C2A3] flex items-center justify-center text-[#59321F]">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#292522]">Distribución por Categorías</h2>
                  <p className="text-sm text-[#59321F]/70">
                    {distributionMode === "stock"
                      ? `Proporción de existencias en almacén · ${currentMonthOption.label}`
                      : `Proporción de salidas (préstamos + consumo) · ${currentMonthOption.label}`}
                  </p>
                </div>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-[#F8F3EB] border border-[#D9C2A3] self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setDistributionMode("stock")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    distributionMode === "stock"
                      ? "bg-[#59321F] text-[#F8F3EB]"
                      : "text-[#59321F]/70 hover:text-[#292522]"
                  }`}
                >
                  % de Stock
                </button>
                <button
                  type="button"
                  onClick={() => setDistributionMode("exits")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    distributionMode === "exits"
                      ? "bg-[#A96F3F] text-[#F8F3EB]"
                      : "text-[#59321F]/70 hover:text-[#292522]"
                  }`}
                >
                  % de Salidas
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex-1 flex items-center justify-center p-12 text-[#59321F]">
                <Loader2 className="w-6 h-6 animate-spin text-[#A96F3F] mr-2" />
                <span>Calculando existencias...</span>
              </div>
            ) : reportData?.categoriesSummary.length === 0 ? (
              <p className="text-[#59321F]/70 text-center py-12">
                No hay {activeScopeMeta.nounPlural} registrados aún en este apartado.
              </p>
            ) : (
              <div className="space-y-4 my-auto">
                {reportData?.categoriesSummary.map((cat, i) => {
                  const pct = distributionMode === "stock" ? cat.percentage : cat.exitsPercentage;
                  return (
                    <div
                      key={i}
                      onClick={() => setSelectedCategory(cat.name)}
                      className="p-3 rounded-xl bg-[#F8F3EB]/80 hover:bg-[#D9C2A3]/30 border border-[#D9C2A3]/60 hover:border-[#A96F3F] cursor-pointer transition-all group"
                    >
                      <div className="flex justify-between items-center mb-1.5 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#292522] group-hover:text-[#59321F] transition-colors">
                            {cat.name}
                          </span>
                          <span className="text-xs text-[#59321F]/60">
                            ({cat.productsCount} {cat.productsCount === 1 ? "artículo" : "artículos"})
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                          <span className="text-[#59321F]/80">
                            Stock: <strong className="text-[#292522] text-sm">{cat.stockInMonth}</strong>
                          </span>
                          <span className="text-rose-700">
                            Salidas: <strong>{cat.exitsInMonth}</strong>
                          </span>
                          <span
                            className="font-mono text-[#292522] font-semibold w-24 text-right"
                            title={
                              distributionMode === "stock"
                                ? "Porcentaje del stock total en almacén"
                                : "Porcentaje del total de salidas del mes"
                            }
                          >
                            {pct}%{" "}
                            <span className="text-[10px] text-[#59321F]/60 font-normal">
                              {distributionMode === "stock" ? "stock" : "salidas"}
                            </span>
                          </span>
                        </div>
                      </div>
                      <div className="w-full bg-[#D9C2A3]/40 rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`h-full ${
                            distributionMode === "exits" ? "bg-[#A96F3F]" : "bg-[#59321F]"
                          } rounded-full transition-all duration-700`}
                          style={{ width: `${pct === 0 ? 0 : Math.max(2, pct)}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}

                <div className="pt-3 mt-2 border-t border-[#D9C2A3] flex flex-wrap items-center justify-between gap-3 text-xs text-[#59321F]/80">
                  <span>
                    Total en almacén:{" "}
                    <strong className="text-[#292522]">{reportData?.metrics.totalStockInMonth ?? 0}</strong> u.
                  </span>
                  <span>
                    Salidas del mes:{" "}
                    <strong className="text-rose-700">{reportData?.metrics.totalExitsInMonth ?? 0}</strong> u.
                  </span>
                  <span>
                    Ingresos del mes:{" "}
                    <strong className="text-emerald-700">{reportData?.metrics.totalEntriesInMonth ?? 0}</strong> u.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Tarjeta de Resumen Rápido y Acceso por Categoría */}
          <div className="bg-white/95 border border-[#D9C2A3] rounded-2xl p-6 flex flex-col justify-between shadow-sm">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-[#D9C2A3]/40 border border-[#D9C2A3] flex items-center justify-center text-[#A96F3F]">
                  <PieChart className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#292522]">Explorador Rápido</h2>
                  <p className="text-sm text-[#59321F]/70">Filtra una categoría con un clic</p>
                </div>
              </div>

              <p className="text-xs text-[#59321F]/80 mb-4">
                Haz clic en cualquiera de las siguientes categorías para aislar y ver el informe específico de sus {activeScopeMeta.nounPlural} en {currentMonthOption.label}:
              </p>

              <div className="flex flex-wrap gap-2">
                {reportData?.availableCategories.length === 0 ? (
                  <p className="text-xs text-[#59321F]/60 italic">
                    Sin categorías disponibles en este apartado.
                  </p>
                ) : (
                  reportData?.availableCategories.map((c) => (
                    <button
                      key={c}
                      onClick={() => setSelectedCategory(c)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#F8F3EB] hover:bg-[#59321F] border border-[#D9C2A3] text-[#59321F] hover:text-[#F8F3EB] transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{c}</span>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#D9C2A3]/30 border border-[#A96F3F]/30 text-xs text-[#59321F] mt-6">
              💡 <strong>Tip de precisión:</strong> Al pulsar una categoría verás el balance detallado producto por producto de ese mes.
            </div>
          </div>
        </div>
      ) : (
        /* VISTA DETALLADA: Categoría Específica */
        <div className="bg-white/95 border border-[#D9C2A3] rounded-2xl p-6 mb-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#D9C2A3]/40 border border-[#D9C2A3] flex items-center justify-center text-[#59321F]">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#292522]">
                  {activeScopeMeta.title} de la Categoría: {selectedCategory}
                </h2>
                <p className="text-sm text-[#59321F]/70">
                  Existencias y rotación registradas en {currentMonthOption.label}
                </p>
              </div>
            </div>

            <button
              onClick={() => setSelectedCategory("all")}
              className="text-xs text-[#59321F] hover:text-[#A96F3F] underline font-semibold cursor-pointer"
            >
              ← Volver al reporte general
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#D9C2A3]/30 border-b border-[#D9C2A3] text-[#59321F] font-semibold text-xs uppercase">
                <tr>
                  <th className="px-6 py-4">{activeScopeMeta.nounSingular}</th>
                  <th className="px-6 py-4">Código (SKU)</th>
                  {selectedScope !== "product" && (
                    <th className="px-6 py-4 text-center">Estado Físico</th>
                  )}
                  <th className="px-6 py-4 text-center">Stock en {currentMonthOption.label.split(" ")[0]}</th>
                  <th className="px-6 py-4 text-center">Préstamos</th>
                  <th className="px-6 py-4 text-center">Consumo</th>
                  <th className="px-6 py-4 text-center">Disponibilidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9C2A3]/50">
                {loading ? (
                  <tr>
                    <td colSpan={selectedScope !== "product" ? 7 : 6} className="px-6 py-8 text-center text-[#59321F]">
                      Cargando {activeScopeMeta.nounPlural} de {selectedCategory}...
                    </td>
                  </tr>
                ) : reportData?.products.length === 0 ? (
                  <tr>
                    <td colSpan={selectedScope !== "product" ? 7 : 6} className="px-6 py-8 text-center text-[#59321F]/70">
                      No hay {activeScopeMeta.nounPlural} registrados en esta categoría en {currentMonthOption.label}.
                    </td>
                  </tr>
                ) : (
                  reportData?.products.map((prod) => {
                    const cond = getConditionStyle(prod.condition);
                    return (
                    <tr key={prod.id} className="hover:bg-[#F8F3EB] transition-colors">
                      <td className="px-6 py-4 font-medium flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-[#F8F3EB] border border-[#D9C2A3] flex items-center justify-center overflow-hidden shrink-0">
                          {prod.image_url ? (
                            <img
                              src={prod.image_url}
                              alt={prod.name}
                              className="w-full h-full object-cover"
                            />
                          ) : prod.itemType === "tool" ? (
                            <Wrench className="w-5 h-5 text-[#A96F3F]" />
                          ) : (
                            <Package2 className="w-5 h-5 text-[#A96F3F]" />
                          )}
                        </div>
                        <span className="text-[#292522] font-semibold">{prod.name}</span>
                      </td>
                      <td className="px-6 py-4 font-mono text-[#59321F]/75 text-xs">{prod.sku}</td>
                      {selectedScope !== "product" && (
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${cond.cls}`}>
                            {cond.label}
                          </span>
                        </td>
                      )}
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`font-bold text-base ${
                            prod.stock === 0
                              ? "text-red-600"
                              : prod.stock < 5
                              ? "text-amber-600"
                              : "text-emerald-700"
                          }`}
                        >
                          {prod.stock}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center font-semibold text-[#59321F]">
                        {prod.loansInMonth}
                      </td>
                      <td className="px-6 py-4 text-center font-semibold text-[#A96F3F]">
                        {prod.consumptionInMonth}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                            prod.stock === 0
                              ? "bg-red-50 text-red-700 border-red-200"
                              : prod.stock < 5
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-emerald-50 text-emerald-800 border-emerald-200"
                          }`}
                        >
                          {prod.stock === 0 ? "Sin existencias" : prod.stock < 5 ? "Stock bajo" : "Disponible"}
                        </span>
                      </td>
                    </tr>
                  );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bitácora de Movimientos del Período */}
      <div className="bg-white/95 border border-[#D9C2A3] rounded-2xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-[#D9C2A3] flex items-center justify-between bg-[#F8F3EB]/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#D9C2A3]/40 border border-[#D9C2A3] flex items-center justify-center text-[#59321F]">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#292522]">Movimientos Registrados en {currentMonthOption.label}</h2>
              <p className="text-sm text-[#59321F]/70">
                Historial de préstamos, consumos e ingresos para {selectedCategory === "all" ? "todas las categorías" : `la categoría ${selectedCategory}`}
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[720px]">
            <thead className="bg-[#D9C2A3]/30 border-b border-[#D9C2A3] text-[#59321F] font-semibold">
            <tr>
              <th className="px-6 py-4">Fecha</th>
              <th className="px-6 py-4">{activeScopeMeta.nounSingular}</th>
              <th className="px-6 py-4">Categoría</th>
              <th className="px-6 py-4">Tipo de Movimiento</th>
              <th className="px-6 py-4 text-center">Cantidad</th>
              <th className="px-6 py-4">Responsable</th>
              <th className="px-6 py-4">Detalle / Motivo</th>
              {canDelete && <th className="px-6 py-4 text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D9C2A3]/50">
            {loading ? (
              <tr>
                <td colSpan={canDelete ? 8 : 7} className="px-6 py-12 text-center text-[#59321F]">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#A96F3F]" />
                    <span>Cargando movimientos...</span>
                  </div>
                </td>
              </tr>
            ) : reportData?.movements.length === 0 ? (
              <tr>
                <td colSpan={canDelete ? 8 : 7} className="px-6 py-12 text-center text-[#59321F]/70">
                  No se registraron movimientos en este período para la selección actual.
                </td>
              </tr>
            ) : (
              reportData?.movements.map((mov) => (
                <tr key={mov.id} className="hover:bg-[#F8F3EB] transition-colors group">
                  <td className="px-6 py-4 text-[#59321F]/80 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#A96F3F]" />
                    {mov.date}
                  </td>
                  <td className="px-6 py-4 font-medium text-[#292522]">
                    <div>
                      <div className="font-semibold">{mov.productName}</div>
                      <div className="text-xs text-[#59321F]/60 font-mono">{mov.sku}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-0.5 rounded bg-[#D9C2A3]/40 border border-[#D9C2A3] text-xs text-[#59321F]">
                      {mov.category}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        mov.type === "loan"
                          ? "bg-[#D9C2A3]/40 text-[#59321F] border-[#A96F3F]/40"
                          : mov.type === "consumption"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-emerald-50 text-emerald-800 border-emerald-200"
                      }`}
                    >
                      {mov.type === "loan" ? "Préstamo" : mov.type === "consumption" ? "Consumo" : "Ingreso"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center font-bold text-[#292522]">
                    {mov.type === "consumption" || mov.type === "loan" ? `-${mov.quantity}` : `+${mov.quantity}`}
                  </td>
                  <td className="px-6 py-4 text-[#292522]">{mov.user}</td>
                  <td className="px-6 py-4 text-xs text-[#59321F]/80">{mov.reason}</td>
                  {canDelete && (
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setMovementToDelete(mov)}
                        className="text-red-600 hover:text-white p-1.5 border border-red-200 bg-red-50 hover:bg-red-600 rounded-lg transition-all inline-flex items-center cursor-pointer"
                        title="Eliminar movimiento"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
          </table>
        </div>
      </div>

      {/* Bitácora de Auditoría de Usuarios del Sistema */}
      {(() => {
        const logs = reportData?.auditLogs || [];
        const auditUsers = Array.from(new Set(logs.map((l) => l.actorName))).sort();
        const filteredLogs = logs.filter((l) => {
          const matchUser = selectedAuditUser === "all" || l.actorName === selectedAuditUser;
          const matchType = selectedAuditType === "all" || l.type === selectedAuditType;
          return matchUser && matchType;
        });

        const getActionBadge = (type: string) => {
          switch (type) {
            case "product_added":
              return { label: "Alta / Registro", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" };
            case "product_updated":
              return { label: "Edición / Permisos", cls: "bg-[#D9C2A3]/40 text-[#59321F] border-[#A96F3F]/40" };
            case "loan_created":
              return { label: "Préstamo", cls: "bg-amber-50 text-amber-800 border-amber-200" };
            case "loan_returned":
              return { label: "Devolución", cls: "bg-sky-50 text-sky-800 border-sky-200" };
            default:
              return { label: "Ajuste / Eliminación", cls: "bg-rose-50 text-rose-700 border-rose-200" };
          }
        };

        return (
          <div className="bg-white/95 border border-[#D9C2A3] rounded-2xl overflow-hidden mt-8 shadow-sm">
            <div className="p-6 border-b border-[#D9C2A3] flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#F8F3EB]/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#D9C2A3]/40 border border-[#D9C2A3] flex items-center justify-center text-[#A96F3F]">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#292522]">
                    Auditoría de Usuarios en {currentMonthOption.label}
                  </h2>
                  <p className="text-sm text-[#59321F]/70">
                    Quién ingresó productos, registró préstamos, editó stock, cambió permisos o eliminó registros.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedAuditUser}
                  onChange={(e) => setSelectedAuditUser(e.target.value)}
                  className="bg-white border border-[#D9C2A3] rounded-xl px-3 py-1.5 text-xs text-[#292522] font-medium focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-[#F8F3EB]">
                    Todos los usuarios
                  </option>
                  {auditUsers.map((u) => (
                    <option key={u} value={u} className="bg-[#F8F3EB]">
                      {u}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedAuditType}
                  onChange={(e) => setSelectedAuditType(e.target.value)}
                  className="bg-white border border-[#D9C2A3] rounded-xl px-3 py-1.5 text-xs text-[#292522] font-medium focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-[#F8F3EB]">
                    Todas las acciones
                  </option>
                  <option value="product_added" className="bg-[#F8F3EB]">
                    Altas / Registros
                  </option>
                  <option value="product_updated" className="bg-[#F8F3EB]">
                    Ediciones / Permisos
                  </option>
                  <option value="loan_created" className="bg-[#F8F3EB]">
                    Préstamos
                  </option>
                  <option value="loan_returned" className="bg-[#F8F3EB]">
                    Devoluciones
                  </option>
                  <option value="stock_adjusted" className="bg-[#F8F3EB]">
                    Ajustes / Eliminaciones
                  </option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center text-[#59321F]/70">Cargando bitácora de auditoría...</div>
            ) : filteredLogs.length === 0 ? (
              <div className="p-8 text-center text-[#59321F]/70 text-sm">
                No hay acciones de usuarios registradas para los filtros seleccionados.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#D9C2A3]/30 border-b border-[#D9C2A3] text-[#59321F] font-semibold text-xs uppercase sticky top-0 backdrop-blur-md">
                    <tr>
                      <th className="px-6 py-3.5">Usuario</th>
                      <th className="px-6 py-3.5">Acción</th>
                      <th className="px-6 py-3.5">Detalle en el Sistema</th>
                      <th className="px-6 py-3.5 text-right">Fecha y Hora</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9C2A3]/50">
                    {filteredLogs.map((log) => {
                      const badge = getActionBadge(log.type);
                      return (
                        <tr key={log.id} className="hover:bg-[#F8F3EB] transition-colors">
                          <td className="px-6 py-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#F8F3EB] border border-[#D9C2A3] text-xs font-semibold text-[#292522]">
                              <User className="w-3.5 h-3.5 text-[#A96F3F]" />
                              {log.actorName}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 whitespace-nowrap">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-medium border ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-[#292522]">{log.details}</td>
                          <td className="px-6 py-3.5 text-right text-xs text-[#59321F]/70 font-mono whitespace-nowrap">
                            {log.date}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {/* Confirmación de eliminación */}
      <ConfirmDeleteModal
        open={Boolean(movementToDelete)}
        title="Eliminar Movimiento"
        itemLabel={
          movementToDelete
            ? `${movementToDelete.date} · ${
                movementToDelete.type === "loan"
                  ? "Préstamo"
                  : movementToDelete.type === "consumption"
                  ? "Consumo"
                  : "Ingreso"
              } · ${movementToDelete.quantity}x ${movementToDelete.productName} (${movementToDelete.user})`
            : ""
        }
        description="¿Seguro que deseas eliminar este movimiento del historial?"
        warning={
          movementToDelete?.type === "loan"
            ? "Si el préstamo sigue activo, las unidades se regresarán al stock. El reporte se recalculará."
            : movementToDelete?.type === "consumption"
            ? "Las unidades consumidas se regresarán al stock del producto. El reporte se recalculará."
            : "El movimiento se borrará del historial y el reporte se recalculará."
        }
        loading={isDeleting}
        onConfirm={handleConfirmDeleteMovement}
        onCancel={() => setMovementToDelete(null)}
      />
    </main>
  );
}
