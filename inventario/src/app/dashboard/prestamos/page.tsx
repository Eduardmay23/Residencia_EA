"use client";

import { useState, useEffect } from "react";
import { Search, Plus, Clock, PackageMinus, Printer, Loader2, Trash2, Camera, Upload, Eye, CheckCircle2, X, ImageIcon } from "lucide-react";
import Link from "next/link";
import {
  getLoans,
  getConsumptions,
  createLoan,
  createConsumption,
  updateConsumptionEvidence,
  returnLoan,
  deleteLoan,
  deleteConsumption,
  DbLoanItem,
  DbConsumptionItem,
} from "@/lib/services/loans";
import { getProducts } from "@/lib/services/products";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { Product } from "@/types";
import { useAuth } from "@/context/AuthContext";
import AccessDenied from "@/components/AccessDenied";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

type DeleteTarget =
  | { kind: "loan"; data: DbLoanItem }
  | { kind: "consumption"; data: DbConsumptionItem };

type EvidencePreview = {
  title: string;
  subtitle: string;
  item: string;
  sku: string;
  qty: number;
  user: string;
  deliveredBy?: string;
  dateLabel: string;
  dateValue: string;
  notes?: string;
  imageData?: string | null;
};

async function compressEvidenceImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result as string);
      img.onload = () => {
        const maxDim = 1000;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export default function Prestamos() {
  const { profile, user, isAdmin, canAccess, canDelete, loading: authLoading } = useAuth();
  const actorName = profile?.full_name || user?.email || "Usuario";
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState<"prestamos" | "consumo">("prestamos");
  const [loanStatusFilter, setLoanStatusFilter] = useState<"all" | "active" | "returned">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(false);

  const [loans, setLoans] = useState<DbLoanItem[]>([]);
  const [consumptions, setConsumptions] = useState<DbConsumptionItem[]>([]);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);

  // Form states
  const [movementType, setMovementType] = useState<"prestamo" | "consumo">("prestamo");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [formUser, setFormUser] = useState("");
  const [formQty, setFormQty] = useState("1");
  const [formReason, setFormReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Return modal states
  const [returnTarget, setReturnTarget] = useState<DbLoanItem | null>(null);
  const [returnEvidenceImage, setReturnEvidenceImage] = useState<string | null>(null);
  const [isReturning, setIsReturning] = useState(false);

  // Consumption evidence modal states
  const [consumptionEvidenceTarget, setConsumptionEvidenceTarget] = useState<DbConsumptionItem | null>(null);
  const [consumptionEvidenceImage, setConsumptionEvidenceImage] = useState<string | null>(null);
  const [isSavingConsumptionEvidence, setIsSavingConsumptionEvidence] = useState(false);

  // Evidence preview modal
  const [evidencePreview, setEvidencePreview] = useState<EvidencePreview | null>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const configured = isSupabaseConfigured();
      setIsDbConnected(configured);

      if (configured) {
        try {
          const [loadedLoans, loadedConsumptions, loadedProducts] = await Promise.all([
            getLoans(),
            getConsumptions(),
            getProducts(),
          ]);

          setLoans(loadedLoans);
          setConsumptions(loadedConsumptions);
          setAvailableProducts(loadedProducts);
        } catch (error) {
          console.error("Error al cargar préstamos:", error);
        }
      }
      setLoading(false);
    }

    loadData();
  }, []);

  const handlePrintVoucher = (type: "SALIDA" | "DEVOLUCIÓN" | "CONSUMO INTERNO", data: Record<string, string | number>) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const html = `
      <html>
        <head>
          <title>Comprobante de ${type}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @media print {
               @page { margin: 0; }
               body { padding: 2cm; }
            }
          </style>
        </head>
        <body class="bg-white text-black p-8 font-sans">
          <div class="max-w-2xl mx-auto border-2 border-zinc-200 p-8 rounded-2xl">
            <div class="flex justify-between items-start border-b-2 border-zinc-100 pb-6 mb-6">
              <div>
                <h1 class="text-3xl font-bold uppercase tracking-wider text-zinc-800">VALE DE ${type}</h1>
                <p class="text-zinc-500 mt-1">DECD Control de Inventario</p>
              </div>
              <div class="text-right bg-zinc-50 p-3 rounded-lg border border-zinc-100">
                <p class="font-bold text-xl text-zinc-800">Folio: ${data.id}</p>
                <p class="text-zinc-500 text-sm mt-1">Fecha: ${new Date().toLocaleDateString()}</p>
              </div>
            </div>
            
            <div class="space-y-6 mb-12">
              <div class="grid grid-cols-2 gap-6 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                <div>
                  <p class="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-1">Responsable</p>
                  <p class="text-lg font-semibold text-zinc-800">${data.user}</p>
                </div>
                <div>
                  <p class="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-1">Autorizado por</p>
                  <p class="text-lg font-semibold text-zinc-800">Administración</p>
                </div>
              </div>

              <div>
                <table class="w-full text-left border border-zinc-200 rounded-lg overflow-hidden">
                  <thead class="bg-zinc-50 text-xs font-bold text-zinc-500 uppercase">
                    <tr>
                      <th class="p-3">Concepto / Artículo</th>
                      <th class="p-3">Código (SKU)</th>
                      <th class="p-3 text-center">Cantidad</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-zinc-200 text-sm">
                    <tr>
                      <td class="p-3 font-medium">${data.item}</td>
                      <td class="p-3 font-mono text-zinc-600">${data.sku}</td>
                      <td class="p-3 text-center font-bold">${data.qty || 1}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              ${data.reason
        ? `
                <div class="bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                  <p class="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-1">Motivo</p>
                  <p class="text-sm text-zinc-700">${data.reason}</p>
                </div>
              `
        : ""
      }
            </div>

            <div class="border-t-2 border-dashed border-zinc-200 pt-12 mt-12 grid grid-cols-2 gap-12 text-center">
              <div>
                <div class="border-b border-black w-48 mx-auto mb-2"></div>
                <p class="text-xs font-bold uppercase text-zinc-600">Firma de Quien Entrega</p>
              </div>
              <div>
                <div class="border-b border-black w-48 mx-auto mb-2"></div>
                <p class="text-xs font-bold uppercase text-zinc-600">Firma de Quien Recibe</p>
              </div>
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  const openReturnModal = (loan: DbLoanItem) => {
    setReturnTarget(loan);
    setReturnEvidenceImage(null);
  };

  const handleEvidenceFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressEvidenceImage(file);
      setter(compressed);
    } catch (err) {
      console.error("Error procesando imagen:", err);
      alert("No se pudo cargar la imagen seleccionada.");
    } finally {
      e.target.value = "";
    }
  };

  const handleConfirmReturn = async (printAfter: boolean) => {
    if (!returnTarget) return;
    setIsReturning(true);
    try {
      let returnedDate = new Date().toLocaleDateString();
      if (isDbConnected && returnTarget.id && returnTarget.productId) {
        const res = await returnLoan(
          returnTarget.id,
          returnTarget.productId,
          returnTarget.quantity || 1,
          returnEvidenceImage,
          actorName
        );
        if (res?.returnDate) returnedDate = res.returnDate;
        setAvailableProducts(await getProducts());
      }

      const updatedLoan: DbLoanItem = {
        ...returnTarget,
        status: "returned",
        returnDate: returnedDate,
        returnImageData: returnEvidenceImage,
      };

      setLoans((prev) =>
        prev.map((l) => (l.id === returnTarget.id ? updatedLoan : l))
      );
      setReturnTarget(null);
      setReturnEvidenceImage(null);

      if (printAfter) {
        handlePrintVoucher("DEVOLUCIÓN", updatedLoan as unknown as Record<string, string | number>);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al procesar devolución";
      alert(msg);
    } finally {
      setIsReturning(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !canDelete) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.kind === "loan") {
        if (isDbConnected) await deleteLoan(deleteTarget.data.id, true);
        setLoans((prev) => prev.filter((l) => l.id !== deleteTarget.data.id));
      } else {
        if (isDbConnected) await deleteConsumption(deleteTarget.data.id, true);
        setConsumptions((prev) => prev.filter((c) => c.id !== deleteTarget.data.id));
      }
      if (isDbConnected) {
        setAvailableProducts(await getProducts());
      }
      setDeleteTarget(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "No se pudo eliminar el registro";
      alert("Error: " + msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreateMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !formUser.trim()) {
      alert("Por favor selecciona un producto y especifica el responsable.");
      return;
    }

    const prod = availableProducts.find((p) => p.id === selectedProductId);
    const qty = Number(formQty) || 1;

    if (!prod) {
      alert("Por favor selecciona un producto válido.");
      return;
    }

    if (qty <= 0) {
      alert("La cantidad debe ser mayor a 0.");
      return;
    }

    if (prod.stock < qty) {
      alert(`Stock insuficiente para "${prod.name}". Disponible: ${prod.stock} unidad(es).`);
      return;
    }

    setIsSaving(true);
    try {
      if (movementType === "prestamo") {
        if (isDbConnected) {
          const res = await createLoan({
            productId: selectedProductId,
            loanedTo: formUser.trim(),
            deliveredBy: actorName,
            quantity: qty,
          });
          setLoans((prev) => [
            {
              id: res?.id || `L-${Date.now().toString().slice(-4)}`,
              productId: selectedProductId,
              item: prod.name,
              sku: prod.sku,
              user: formUser.trim(),
              date: new Date().toLocaleDateString(),
              status: "active",
              type: "Préstamo",
              quantity: qty,
            },
            ...prev,
          ]);
        } else {
          setLoans((prev) => [
            {
              id: `L-${Date.now().toString().slice(-4)}`,
              item: prod.name,
              sku: prod.sku,
              user: formUser.trim(),
              date: new Date().toLocaleDateString(),
              status: "active",
              type: "Préstamo",
              quantity: qty,
            },
            ...prev,
          ]);
        }
      } else {
        if (isDbConnected) {
          const res = await createConsumption({
            productId: selectedProductId,
            requestedBy: formUser.trim(),
            dispatchedBy: actorName,
            quantity: qty,
            reason: formReason.trim() || "Consumo regular",
          });
          setConsumptions((prev) => [
            {
              id: res?.id || `C-${Date.now().toString().slice(-4)}`,
              item: prod.name,
              sku: prod.sku,
              user: formUser.trim(),
              dispatchedBy: actorName,
              date: new Date().toLocaleDateString(),
              qty: qty,
              reason: formReason.trim() || "Consumo regular",
              evidenceImageData: null,
              type: "Consumo Local",
            },
            ...prev,
          ]);
        } else {
          setConsumptions((prev) => [
            {
              id: `C-${Date.now().toString().slice(-4)}`,
              item: prod.name,
              sku: prod.sku,
              user: formUser.trim(),
              dispatchedBy: actorName,
              date: new Date().toLocaleDateString(),
              qty: qty,
              reason: formReason.trim() || "Consumo regular",
              evidenceImageData: null,
              type: "Consumo Local",
            },
            ...prev,
          ]);
        }
      }

      if (isDbConnected) {
        setAvailableProducts(await getProducts());
      }

      setIsModalOpen(false);
      setFormUser("");
      setFormQty("1");
      setFormReason("");
      setSelectedProductId("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al registrar salida";
      alert(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const activeLoansCount = loans.filter((l) => l.status === "active").length;
  const returnedLoansCount = loans.filter((l) => l.status === "returned").length;

  const filteredLoans = loans.filter((l) => {
    const matchesStatus = loanStatusFilter === "all" || l.status === loanStatusFilter;
    const matchesSearch =
      l.item.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.sku.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const openConsumptionEvidenceModal = (cons: DbConsumptionItem) => {
    setConsumptionEvidenceTarget(cons);
    setConsumptionEvidenceImage(cons.evidenceImageData || null);
  };

  const handleSaveConsumptionEvidence = async () => {
    if (!consumptionEvidenceTarget || !consumptionEvidenceImage) return;
    setIsSavingConsumptionEvidence(true);
    try {
      if (isDbConnected) {
        await updateConsumptionEvidence(
          consumptionEvidenceTarget.id,
          consumptionEvidenceImage,
          actorName
        );
      }
      setConsumptions((prev) =>
        prev.map((c) =>
          c.id === consumptionEvidenceTarget.id
            ? { ...c, evidenceImageData: consumptionEvidenceImage }
            : c
        )
      );
      setConsumptionEvidenceTarget(null);
      setConsumptionEvidenceImage(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "No se pudo guardar la evidencia";
      alert("Error: " + msg);
    } finally {
      setIsSavingConsumptionEvidence(false);
    }
  };

  const filteredConsumption = consumptions.filter(
    (c) =>
      c.item.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!authLoading && !isAdmin && !canAccess("loans")) {
    return (
      <AccessDenied
        title="Acceso Restringido a Préstamos"
        message="El Administrador no te ha otorgado permisos para gestionar salidas o devoluciones de inventario."
      />
    );
  }

  return (
    <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
      <header className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 mb-6 md:mb-8">
        <div>
          <div className="flex items-center gap-2 text-sm text-[#59321F]/70 mb-2">
            <Link href="/dashboard" className="hover:text-[#59321F] transition-colors">
              Dashboard
            </Link>
            <span>/</span>
            <span className="text-[#292522] font-medium">Movimientos y Salidas</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#292522]">Préstamos y Consumo</h1>
          </div>
          <p className="text-[#59321F]/80 mt-1">Control de salidas de equipos retornables y suministros internos.</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => {
              setMovementType(activeTab === "consumo" ? "consumo" : "prestamo");
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-sm font-semibold transition-all shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nueva Salida
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-[#D9C2A3] mb-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab("prestamos")}
          className={`flex items-center gap-2 pb-3 px-1 text-sm font-medium border-b-2 transition-colors cursor-pointer ${activeTab === "prestamos"
            ? "border-[#59321F] text-[#292522] font-semibold"
            : "border-transparent text-[#59321F]/60 hover:text-[#292522]"
            }`}
        >
          <Clock className="w-4 h-4" />
          Préstamos y Devoluciones
          <span className="ml-1.5 px-2 py-0.5 text-xs bg-[#D9C2A3]/50 rounded-full text-[#59321F] font-semibold">
            {activeLoansCount} activos
          </span>
        </button>
        <button
          onClick={() => setActiveTab("consumo")}
          className={`flex items-center gap-2 pb-3 px-1 text-sm font-medium border-b-2 transition-colors cursor-pointer ${activeTab === "consumo"
            ? "border-[#A96F3F] text-[#292522] font-semibold"
            : "border-transparent text-[#59321F]/60 hover:text-[#292522]"
            }`}
        >
          <PackageMinus className="w-4 h-4" />
          Consumo Local / Suministros
          <span className="ml-1.5 px-2 py-0.5 text-xs bg-[#D9C2A3]/50 rounded-full text-[#59321F] font-semibold">
            {filteredConsumption.length}
          </span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="bg-white/90 border border-[#D9C2A3] rounded-2xl p-4 mb-6 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 shadow-sm">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A96F3F]" />
          <input
            type="text"
            placeholder="Buscar por artículo, usuario o folio..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#F8F3EB] border border-[#D9C2A3] text-[#292522] rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 focus:border-[#A96F3F] placeholder:text-[#292522]/45"
          />
        </div>
        {activeTab === "prestamos" && (
          <div className="inline-flex p-1 rounded-xl bg-[#F8F3EB] border border-[#D9C2A3] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setLoanStatusFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${loanStatusFilter === "all"
                ? "bg-[#59321F] text-[#F8F3EB]"
                : "text-[#59321F]/70 hover:text-[#292522]"
                }`}
            >
              Todos ({loans.length})
            </button>
            <button
              type="button"
              onClick={() => setLoanStatusFilter("active")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${loanStatusFilter === "active"
                ? "bg-[#A96F3F] text-[#F8F3EB]"
                : "text-[#59321F]/70 hover:text-[#292522]"
                }`}
            >
              En Uso ({activeLoansCount})
            </button>
            <button
              type="button"
              onClick={() => setLoanStatusFilter("returned")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${loanStatusFilter === "returned"
                ? "bg-emerald-600 text-white"
                : "text-[#59321F]/70 hover:text-[#292522]"
                }`}
            >
              Devueltos ({returnedLoansCount})
            </button>
          </div>
        )}
      </div>

      {/* Table Content */}
      <div className="bg-white/95 border border-[#D9C2A3] rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center flex items-center justify-center gap-2 text-[#59321F]">
            <Loader2 className="w-5 h-5 animate-spin text-[#A96F3F]" />
            <span>Cargando movimientos...</span>
          </div>
        ) : activeTab === "prestamos" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[680px]">
              <thead className="bg-[#D9C2A3]/30 border-b border-[#D9C2A3] text-[#59321F] font-semibold">
                <tr>
                  <th className="px-6 py-4">Folio</th>
                  <th className="px-6 py-4">Equipo / Artículo</th>
                  <th className="px-6 py-4">Responsable</th>
                  <th className="px-6 py-4">Fechas</th>
                  <th className="px-6 py-4 text-center">Estado</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9C2A3]/50">
                {filteredLoans.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-[#59321F]/70">
                      {loanStatusFilter === "returned"
                        ? "No hay devoluciones registradas aún."
                        : loanStatusFilter === "active"
                          ? "No hay préstamos activos en este momento."
                          : "No hay préstamos registrados aún."}
                    </td>
                  </tr>
                ) : (
                  filteredLoans.map((loan) => (
                    <tr key={loan.id} className="hover:bg-[#F8F3EB] transition-colors group">
                      <td className="px-6 py-4 font-mono text-xs text-[#59321F]/70">{loan.id.slice(0, 8)}</td>
                      <td className="px-6 py-4 font-medium">
                        <div>
                          <div className="text-[#292522] font-semibold">
                            {loan.item}{" "}
                            <span className="text-xs font-normal text-[#59321F]/70">({loan.quantity || 1} u.)</span>
                          </div>
                          <div className="text-xs text-[#59321F]/60 font-mono">{loan.sku}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-[#292522] font-medium">{loan.user}</div>
                        {loan.deliveredBy && (
                          <div className="text-xs text-[#59321F]/65">Entregó: {loan.deliveredBy}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <div className="text-[#59321F]/80">Salida: {loan.date}</div>
                        {loan.status === "returned" && loan.returnDate && (
                          <div className="text-emerald-700 font-medium mt-0.5">
                            Devuelto: {loan.returnDate}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {loan.status === "returned" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-medium border border-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Devuelto
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-medium border border-amber-300">
                            En Uso
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            onClick={() =>
                              handlePrintVoucher(
                                loan.status === "returned" ? "DEVOLUCIÓN" : "SALIDA",
                                loan as unknown as Record<string, string | number>
                              )
                            }
                            className="text-[#59321F] hover:text-[#F8F3EB] p-1.5 border border-[#D9C2A3] bg-[#F8F3EB] hover:bg-[#59321F] rounded-lg transition-all cursor-pointer"
                            title={loan.status === "returned" ? "Imprimir Vale de Devolución" : "Imprimir Vale de Salida"}
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          {loan.status === "active" ? (
                            <button
                              onClick={() => openReturnModal(loan)}
                              className="text-emerald-800 hover:text-white font-medium text-xs border border-emerald-300 bg-emerald-50 hover:bg-emerald-700 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                            >
                              Registrar Devolución
                            </button>
                          ) : (
                            loan.returnImageData && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEvidencePreview({
                                    title: "Evidencia de Devolución",
                                    subtitle: `Folio ${loan.id.slice(0, 8)}`,
                                    item: loan.item,
                                    sku: loan.sku,
                                    qty: loan.quantity || 1,
                                    user: loan.user,
                                    deliveredBy: loan.deliveredBy,
                                    dateLabel: "Fecha de devolución",
                                    dateValue: loan.returnDate || loan.date,
                                    imageData: loan.returnImageData,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 text-[#59321F] hover:text-[#F8F3EB] font-medium text-xs border border-[#D9C2A3] bg-[#F8F3EB] hover:bg-[#59321F] px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Ver evidencia
                              </button>
                            )
                          )}
                          {canDelete && (
                            <button
                              onClick={() => setDeleteTarget({ kind: "loan", data: loan })}
                              className="text-red-600 hover:text-white p-1.5 border border-red-200 bg-red-50 hover:bg-red-600 rounded-lg transition-all cursor-pointer"
                              title="Eliminar préstamo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[680px]">
              <thead className="bg-[#D9C2A3]/30 border-b border-[#D9C2A3] text-[#59321F] font-semibold">
                <tr>
                  <th className="px-6 py-4">ID Consumo</th>
                  <th className="px-6 py-4">Suministro</th>
                  <th className="px-6 py-4">Departamento/Usuario</th>
                  <th className="px-6 py-4 text-center">Cantidad</th>
                  <th className="px-6 py-4">Fecha / Motivo</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9C2A3]/50">
                {filteredConsumption.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-[#59321F]/70">
                      No se encontraron registros de consumo.
                    </td>
                  </tr>
                ) : (
                  filteredConsumption.map((cons) => (
                    <tr key={cons.id} className="hover:bg-[#F8F3EB] transition-colors group">
                      <td className="px-6 py-4 font-mono text-xs text-[#59321F]/70">{cons.id.slice(0, 8)}</td>
                      <td className="px-6 py-4 font-medium flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#D9C2A3]/40 border border-[#D9C2A3] flex items-center justify-center text-[#59321F]">
                          <PackageMinus className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-[#292522] font-semibold">{cons.item}</div>
                          <div className="text-xs text-[#59321F]/60 font-mono">{cons.sku}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-[#292522] font-medium">{cons.user}</div>
                        {cons.dispatchedBy && (
                          <div className="text-xs text-[#59321F]/65">Entregó: {cons.dispatchedBy}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center font-bold text-rose-700">-{cons.qty}</td>
                      <td className="px-6 py-4">
                        <div className="text-[#292522]">{cons.date}</div>
                        <div className="text-xs text-[#59321F]/70 mt-0.5">{cons.reason}</div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {cons.evidenceImageData ? (
                            <button
                              type="button"
                              onClick={() =>
                                setEvidencePreview({
                                  title: "Evidencia de Consumo",
                                  subtitle: `Registro ${cons.id.slice(0, 8)}`,
                                  item: cons.item,
                                  sku: cons.sku,
                                  qty: cons.qty,
                                  user: cons.user,
                                  deliveredBy: cons.dispatchedBy,
                                  dateLabel: "Fecha de entrega",
                                  dateValue: cons.date,
                                  notes: cons.reason,
                                  imageData: cons.evidenceImageData,
                                })
                              }
                              className="inline-flex items-center gap-1.5 text-[#59321F] hover:text-[#F8F3EB] font-medium text-xs border border-[#D9C2A3] bg-[#F8F3EB] hover:bg-[#59321F] px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Ver evidencia
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openConsumptionEvidenceModal(cons)}
                              className="inline-flex items-center gap-1.5 text-emerald-800 hover:text-white font-medium text-xs border border-emerald-300 bg-emerald-50 hover:bg-emerald-700 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              Subir evidencia
                            </button>
                          )}
                          <button
                            onClick={() =>
                              handlePrintVoucher(
                                "CONSUMO INTERNO",
                                cons as unknown as Record<string, string | number>
                              )
                            }
                            className="text-[#59321F] hover:text-[#F8F3EB] font-medium p-1.5 border border-[#D9C2A3] bg-[#F8F3EB] hover:bg-[#59321F] rounded-lg transition-all inline-flex items-center cursor-pointer"
                            title="Imprimir Vale de Consumo"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          {canDelete && (
                            <button
                              onClick={() => setDeleteTarget({ kind: "consumption", data: cons })}
                              className="text-red-600 hover:text-white p-1.5 border border-red-200 bg-red-50 hover:bg-red-600 rounded-lg transition-all inline-flex items-center cursor-pointer"
                              title="Eliminar consumo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmación de eliminación */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={deleteTarget?.kind === "loan" ? "Eliminar Préstamo" : "Eliminar Consumo"}
        itemLabel={
          deleteTarget
            ? deleteTarget.kind === "loan"
              ? `${deleteTarget.data.item} — ${deleteTarget.data.quantity || 1} unidad(es) prestadas a ${deleteTarget.data.user}`
              : `${deleteTarget.data.item} — ${deleteTarget.data.qty} unidad(es) para ${deleteTarget.data.user}`
            : ""
        }
        warning={
          deleteTarget?.kind === "loan"
            ? "Las unidades prestadas se regresarán automáticamente al stock disponible del producto."
            : "Las unidades consumidas se regresarán automáticamente al stock disponible del producto."
        }
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Modal de Salida */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm">
          <div className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-[#292522]">
            <div className="p-6 border-b border-[#D9C2A3] bg-white/60 shrink-0">
              <h2 className="text-xl font-bold text-[#292522]">Registrar Nueva Salida</h2>
              <p className="text-sm text-[#59321F]/70">Selecciona el tipo de movimiento de inventario.</p>
            </div>
            <form onSubmit={handleCreateMovement} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <label className="text-sm font-medium text-[#59321F] mb-1.5 block">Tipo de Salida</label>
                  <select
                    value={movementType}
                    onChange={(e) => setMovementType(e.target.value as "prestamo" | "consumo")}
                    className="w-full bg-white border border-[#D9C2A3] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 text-[#292522] appearance-none"
                  >
                    <option value="prestamo" className="bg-[#F8F3EB]">
                      Préstamo (Equipos retornables)
                    </option>
                    <option value="consumo" className="bg-[#F8F3EB]">
                      Consumo Local (Suministros no retornables)
                    </option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                    Producto / Artículo *
                  </label>
                  <select
                    required
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full bg-white border border-[#D9C2A3] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 text-[#292522] appearance-none"
                  >
                    <option value="" disabled className="bg-[#F8F3EB] text-[#59321F]/50">
                      {availableProducts.length > 0
                        ? "Selecciona un producto..."
                        : "No hay productos en inventario. Registra uno primero en Productos."}
                    </option>
                    {availableProducts.map((p) => (
                      <option
                        key={p.id}
                        value={p.id}
                        disabled={p.stock <= 0}
                        className="bg-[#F8F3EB] disabled:text-zinc-400"
                      >
                        {p.name} ({p.stock > 0 ? `Stock: ${p.stock}` : "Agotado"})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                      Cantidad *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={availableProducts.find((p) => p.id === selectedProductId)?.stock || undefined}
                      required
                      value={formQty}
                      onChange={(e) => setFormQty(e.target.value.replace(/^0+(?=\d)/, ""))}
                      placeholder="1"
                      className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                      Responsable *
                    </label>
                    <input
                      type="text"
                      required
                      value={formUser}
                      onChange={(e) => setFormUser(e.target.value)}
                      className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40"
                      placeholder="Ej. Ana Martínez / Depto. IT"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                    Motivo / Observaciones
                  </label>
                  <textarea
                    value={formReason}
                    onChange={(e) => setFormReason(e.target.value)}
                    className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 min-h-[80px]"
                    placeholder="Ej. Préstamo para evento en exteriores..."
                  ></textarea>
                </div>
              </div>
              <div className="p-6 border-t border-[#D9C2A3] bg-white/50 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#59321F] hover:text-[#292522] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isSaving ? "Guardando..." : "Confirmar Salida"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal de Registrar Devolución (con evidencia opcional) */}
      {returnTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm"
          onClick={() => !isReturning && setReturnTarget(null)}
        >
          <div
            className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden text-[#292522]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-[#D9C2A3] bg-white/60 flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-[#292522]">Registrar Devolución</h2>
                <p className="text-xs text-[#59321F]/70 mt-0.5">
                  El stock se reintegrará automáticamente al inventario.
                </p>
              </div>
              <button
                type="button"
                disabled={isReturning}
                onClick={() => setReturnTarget(null)}
                className="p-1.5 rounded-lg text-[#59321F]/60 hover:text-[#292522] hover:bg-[#D9C2A3]/40 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-white border border-[#D9C2A3] space-y-1.5 text-sm">
                <div className="font-bold text-[#292522] text-base">{returnTarget.item}</div>
                <div className="text-xs font-mono text-[#59321F]/70">SKU: {returnTarget.sku}</div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#59321F]/80 pt-1">
                  <span>
                    Cantidad: <strong className="text-[#292522]">{returnTarget.quantity || 1} u.</strong>
                  </span>
                  <span>
                    Responsable: <strong className="text-[#292522]">{returnTarget.user}</strong>
                  </span>
                  <span>
                    Salida: <strong className="text-[#292522]">{returnTarget.date}</strong>
                  </span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-[#59321F] mb-2 block">
                  Foto de evidencia (Opcional)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {returnEvidenceImage ? (
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#D9C2A3] shrink-0">
                      <img
                        src={returnEvidenceImage}
                        alt="Evidencia de devolución"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setReturnEvidenceImage(null)}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-xs cursor-pointer"
                        title="Quitar foto"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-white border border-dashed border-[#D9C2A3] flex items-center justify-center text-[#A96F3F] shrink-0">
                      <ImageIcon className="w-7 h-7" />
                    </div>
                  )}
                  <div className="flex flex-col gap-2 flex-1 min-w-[160px]">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-xs font-medium cursor-pointer transition-colors">
                        <Camera className="w-3.5 h-3.5" />
                        <span>Cámara</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => handleEvidenceFileChange(e, setReturnEvidenceImage)}
                          className="hidden"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#D9C2A3]/30 border border-[#D9C2A3] text-[#292522] rounded-lg text-xs font-medium cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Subir foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleEvidenceFileChange(e, setReturnEvidenceImage)}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <p className="text-[11px] text-[#59321F]/65">
                      Puedes confirmar la devolución con o sin foto.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#D9C2A3] bg-white/50 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={isReturning}
                onClick={() => setReturnTarget(null)}
                className="px-3.5 py-2 text-sm font-medium text-[#59321F] hover:text-[#292522] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isReturning}
                onClick={() => handleConfirmReturn(false)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isReturning && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Confirmar Devolución</span>
              </button>
              <button
                type="button"
                disabled={isReturning}
                onClick={() => handleConfirmReturn(true)}
                className="px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                <span>Devolver e Imprimir</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Subir Evidencia de Consumo (después de registrar la salida) */}
      {consumptionEvidenceTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm"
          onClick={() => !isSavingConsumptionEvidence && setConsumptionEvidenceTarget(null)}
        >
          <div
            className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden text-[#292522]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-[#D9C2A3] bg-white/60 flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-[#292522]">Subir Evidencia de Consumo</h2>
                <p className="text-xs text-[#59321F]/70 mt-0.5">
                  Adjunta una foto como respaldo de este consumo.
                </p>
              </div>
              <button
                type="button"
                disabled={isSavingConsumptionEvidence}
                onClick={() => setConsumptionEvidenceTarget(null)}
                className="p-1.5 rounded-lg text-[#59321F]/60 hover:text-[#292522] hover:bg-[#D9C2A3]/40 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-white border border-[#D9C2A3] space-y-1.5 text-sm">
                <div className="font-bold text-[#292522] text-base">{consumptionEvidenceTarget.item}</div>
                <div className="text-xs font-mono text-[#59321F]/70">SKU: {consumptionEvidenceTarget.sku}</div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#59321F]/80 pt-1">
                  <span>
                    Cantidad: <strong className="text-[#292522]">-{consumptionEvidenceTarget.qty} u.</strong>
                  </span>
                  <span>
                    Responsable: <strong className="text-[#292522]">{consumptionEvidenceTarget.user}</strong>
                  </span>
                  <span>
                    Fecha: <strong className="text-[#292522]">{consumptionEvidenceTarget.date}</strong>
                  </span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-[#59321F] mb-2 block">
                  Foto de evidencia
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {consumptionEvidenceImage ? (
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#D9C2A3] shrink-0">
                      <img
                        src={consumptionEvidenceImage}
                        alt="Evidencia de consumo"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setConsumptionEvidenceImage(null)}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-xs cursor-pointer"
                        title="Quitar foto"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-white border border-dashed border-[#D9C2A3] flex items-center justify-center text-[#A96F3F] shrink-0">
                      <ImageIcon className="w-7 h-7" />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-xs font-medium cursor-pointer transition-colors">
                      <Camera className="w-3.5 h-3.5" />
                      <span>Cámara</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => handleEvidenceFileChange(e, setConsumptionEvidenceImage)}
                        className="hidden"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#D9C2A3]/30 border border-[#D9C2A3] text-[#292522] rounded-lg text-xs font-medium cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Subir foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleEvidenceFileChange(e, setConsumptionEvidenceImage)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#D9C2A3] bg-white/50 flex justify-end gap-2">
              <button
                type="button"
                disabled={isSavingConsumptionEvidence}
                onClick={() => setConsumptionEvidenceTarget(null)}
                className="px-3.5 py-2 text-sm font-medium text-[#59321F] hover:text-[#292522] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSavingConsumptionEvidence || !consumptionEvidenceImage}
                onClick={handleSaveConsumptionEvidence}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSavingConsumptionEvidence && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Guardar Evidencia</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Ver Evidencia */}
      {evidencePreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm"
          onClick={() => setEvidencePreview(null)}
        >
          <div
            className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-[#292522]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-[#D9C2A3] bg-white/60 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-[#292522]">{evidencePreview.title}</h2>
                <p className="text-xs text-[#59321F]/70">{evidencePreview.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setEvidencePreview(null)}
                className="p-1.5 rounded-lg text-[#59321F]/60 hover:text-[#292522] hover:bg-[#D9C2A3]/40 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {evidencePreview.imageData && (
                <div className="rounded-xl overflow-hidden border border-[#D9C2A3] bg-white flex items-center justify-center max-h-80">
                  <img
                    src={evidencePreview.imageData}
                    alt={evidencePreview.title}
                    className="max-h-80 w-auto object-contain"
                  />
                </div>
              )}
              <div className="p-4 rounded-xl bg-white border border-[#D9C2A3] grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#59321F]/65 block">Artículo</span>
                  <strong className="text-[#292522] text-sm">{evidencePreview.item}</strong>
                </div>
                <div>
                  <span className="text-[#59321F]/65 block">Cantidad</span>
                  <strong className="text-[#292522] text-sm">{evidencePreview.qty} u.</strong>
                </div>
                <div>
                  <span className="text-[#59321F]/65 block">Responsable</span>
                  <strong className="text-[#292522]">{evidencePreview.user}</strong>
                </div>
                <div>
                  <span className="text-[#59321F]/65 block">{evidencePreview.dateLabel}</span>
                  <strong className="text-[#292522]">{evidencePreview.dateValue}</strong>
                </div>
                {evidencePreview.deliveredBy && (
                  <div className="col-span-2">
                    <span className="text-[#59321F]/65 block">Autorizó / Entregó</span>
                    <strong className="text-[#292522]">{evidencePreview.deliveredBy}</strong>
                  </div>
                )}
                {evidencePreview.notes && (
                  <div className="col-span-2">
                    <span className="text-[#59321F]/65 block">Motivo / Observaciones</span>
                    <span className="text-[#292522]">{evidencePreview.notes}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-[#D9C2A3] bg-white/50 flex justify-end">
              <button
                type="button"
                onClick={() => setEvidencePreview(null)}
                className="px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-sm font-semibold transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
