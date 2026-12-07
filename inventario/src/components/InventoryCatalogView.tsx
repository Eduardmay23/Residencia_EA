"use client";

import { useState, useRef, useEffect } from "react";
import {
  Package2,
  Wrench,
  Search,
  Filter,
  Plus,
  Download,
  Camera,
  Image as ImageIcon,
  X,
  Loader2,
  Eye,
  ChevronDown,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Tag,
  Hash,
  Calendar,
  Trash2,
  Pencil,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { getProducts, createProduct, updateProduct, deleteProduct } from "@/lib/services/products";
import {
  getCategories,
  createCategory,
  deleteCategory,
  formatCategoryName,
  normalizeCategoryKey,
  isReservedToolsCategory,
} from "@/lib/services/categories";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { ItemType, ItemCondition } from "@/types";

// Las herramientas no manejan categorías propias: se guardan con este valor fijo
const TOOLS_CATEGORY_NAME = "Herramientas";
import AccessDenied from "@/components/AccessDenied";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

interface CatalogItem {
  id?: string;
  name: string;
  sku: string;
  cat: string;
  stock: number;
  loaned: number;
  lowStockThreshold?: number;
  condition: ItemCondition;
  status: "ok" | "warning" | "danger";
  image_url?: string | null;
  created_at?: string;
}

const CONDITION_META: Record<
  ItemCondition,
  { label: string; badgeClass: string }
> = {
  nuevo: {
    label: "Nuevo",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  bueno: {
    label: "Bueno",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-300",
  },
  regular: {
    label: "Regular",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
  },
  mantenimiento: {
    label: "En mantenimiento",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-300",
  },
  danado: {
    label: "Dañado",
    badgeClass: "bg-red-100 text-red-800 border-red-300",
  },
};

export default function InventoryCatalogView({ itemType }: { itemType: ItemType }) {
  const isTool = itemType === "tool";
  const singular = isTool ? "Herramienta" : "Producto";
  const plural = isTool ? "Herramientas" : "Productos";
  const TitleIcon = isTool ? Wrench : Package2;

  const { profile, user, isAdmin, canAccess, canDelete, loading: authLoading } = useAuth();
  const actorName = profile?.full_name || user?.email || "Usuario";
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");

  // Modals
  const [previewItem, setPreviewItem] = useState<CatalogItem | null>(null);
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<CatalogItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [itemImage, setItemImage] = useState<string | null>(null);

  // Form states
  const [formName, setFormName] = useState("");
  const [formSku, setFormSku] = useState("");
  const [formStock, setFormStock] = useState<string>("");
  const [formCategory, setFormCategory] = useState("");
  const [formCondition, setFormCondition] = useState<ItemCondition>("bueno");
  const [formItemType, setFormItemType] = useState<ItemType>(itemType);
  const [isSavingItem, setIsSavingItem] = useState(false);

  // Form state for new category
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  // Camera states
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Cargar datos al iniciar
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const configured = isSupabaseConfigured();
      setIsDbConnected(configured);

      if (configured) {
        try {
          const [dbItems, dbCategories] = await Promise.all([
            getProducts(itemType),
            getCategories(),
          ]);

          setItems(
            dbItems.map((p) => ({
              id: p.id,
              name: p.name,
              sku: p.sku,
              cat: p.category,
              stock: p.stock,
              loaned: p.loaned,
              lowStockThreshold: p.lowStockThreshold,
              condition: p.condition || "bueno",
              image_url: p.image_url,
              created_at: p.created_at,
              status: p.stock === 0 ? "danger" : p.stock < (p.lowStockThreshold || 5) ? "warning" : "ok",
            }))
          );

          const uniqueCategories = Array.from(
            new Set([
              ...dbCategories.map((c) => c.name),
              ...dbItems.map((p) => p.category).filter(Boolean),
            ])
          );
          setCategories(uniqueCategories);
        } catch (error) {
          console.error("Error cargando datos de Supabase:", error);
        }
      }
      setLoading(false);
    }

    loadData();
  }, [itemType]);

  const startCamera = async () => {
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      streamRef.current = stream;
    } catch (err) {
      console.error("Error al acceder a la cámara:", err);
      alert("No se pudo acceder a la cámara. Por favor verifica los permisos del navegador.");
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        setItemImage(canvas.toDataURL("image/jpeg"));
        stopCamera();
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setItemImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormName("");
    setFormSku("");
    setFormStock("");
    setFormCategory("");
    setFormCondition("bueno");
    setFormItemType(itemType);
    setItemImage(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: CatalogItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormSku(item.sku);
    setFormStock(String(item.stock));
    setFormCategory(item.cat);
    setFormCondition(item.condition || "bueno");
    setFormItemType(itemType);
    setItemImage(item.image_url || null);
    setPreviewItem(null);
    setIsModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    // Las herramientas no usan categoría: se guardan automáticamente como "Herramientas"
    const targetIsTool = (editingItem ? formItemType : itemType) === "tool";
    const finalCategory = targetIsTool ? TOOLS_CATEGORY_NAME : formCategory;

    if (!formName.trim()) {
      alert("Por favor completa el nombre.");
      return;
    }
    if (!targetIsTool && (!formCategory || isReservedToolsCategory(formCategory))) {
      alert("Por favor selecciona una categoría para el producto.");
      return;
    }

    const finalSku = formSku.trim() || "SIN CODIGO";

    setIsSavingItem(true);
    try {
      const parsedStock = Number(formStock) || 0;
      if (editingItem) {
        if (isDbConnected && editingItem.id) {
          const updated = await updateProduct(editingItem.id, {
            name: formName.trim(),
            sku: finalSku,
            category_name: finalCategory,
            stock: parsedStock,
            item_type: formItemType,
            condition: formCondition,
            image_url: itemImage,
            updatedBy: actorName,
          });
          if (updated) {
            if (formItemType !== itemType) {
              // Se movió al otro apartado (Producto <-> Herramienta)
              setItems((prev) => prev.filter((p) => p.id !== editingItem.id));
            } else {
              setItems((prev) =>
                prev.map((p) =>
                  p.id === editingItem.id
                    ? {
                      id: updated.id,
                      name: updated.name,
                      sku: updated.sku,
                      cat: updated.category,
                      stock: updated.stock,
                      loaned: updated.loaned,
                      lowStockThreshold: updated.lowStockThreshold,
                      condition: updated.condition || formCondition,
                      image_url: updated.image_url,
                      created_at: updated.created_at,
                      status:
                        updated.stock === 0
                          ? "danger"
                          : updated.stock < (updated.lowStockThreshold || 5)
                            ? "warning"
                            : "ok",
                    }
                    : p
                )
              );
            }
          }
        } else {
          setItems((prev) =>
            prev.map((p) =>
              p === editingItem
                ? {
                  ...p,
                  name: formName.trim(),
                  sku: finalSku,
                  cat: finalCategory,
                  stock: parsedStock,
                  condition: formCondition,
                  image_url: itemImage,
                  status: parsedStock === 0 ? "danger" : parsedStock < 5 ? "warning" : "ok",
                }
                : p
            )
          );
        }
      } else if (isDbConnected) {
        const created = await createProduct({
          name: formName.trim(),
          sku: finalSku,
          category_name: finalCategory,
          stock: parsedStock,
          item_type: itemType,
          condition: formCondition,
          image_url: itemImage,
          createdBy: actorName,
        });

        if (created) {
          setItems((prev) => [
            {
              id: created.id,
              name: created.name,
              sku: created.sku,
              cat: created.category,
              stock: created.stock,
              loaned: created.loaned,
              lowStockThreshold: created.lowStockThreshold,
              condition: created.condition || formCondition,
              image_url: created.image_url,
              created_at: created.created_at,
              status: created.stock === 0 ? "danger" : created.stock < 5 ? "warning" : "ok",
            },
            ...prev,
          ]);
        }
      } else {
        const newLocalItem: CatalogItem = {
          name: formName.trim(),
          sku: finalSku,
          cat: finalCategory,
          stock: parsedStock,
          loaned: 0,
          lowStockThreshold: 5,
          condition: formCondition,
          image_url: itemImage,
          created_at: new Date().toISOString(),
          status: parsedStock === 0 ? "danger" : parsedStock < 5 ? "warning" : "ok",
        };
        setItems((prev) => [newLocalItem, ...prev]);
      }

      setEditingItem(null);
      setFormName("");
      setFormSku("");
      setFormStock("");
      setFormCategory("");
      setFormCondition("bueno");
      setItemImage(null);
      setIsModalOpen(false);
    } catch (err: unknown) {
      const rawMsg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
          ? String((err as { message: unknown }).message)
          : `Error al guardar ${singular.toLowerCase()}`;
      const friendlyMsg = rawMsg.includes("products_sku_key")
        ? 'Ya existe un artículo con ese SKU. Para permitir SKU repetidos (como "SIN CODIGO" o fechas), ejecuta permitir_sku_repetido.sql en Supabase.'
        : rawMsg;
      alert("Error: " + friendlyMsg);
    } finally {
      setIsSavingItem(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = formatCategoryName(newCategoryName);
    if (!formatted) return;

    // Bloquear "Herramienta(s)" en el apartado de Productos (en mayúsculas, minúsculas o con acentos)
    if (!isTool && isReservedToolsCategory(formatted)) {
      alert(
        'La categoría "Herramientas" está deshabilitada en Productos porque ya existe un apartado dedicado para Herramientas.'
      );
      return;
    }

    setIsSavingCategory(true);
    try {
      let finalName = formatted;
      if (isDbConnected) {
        const res = await createCategory(formatted);
        finalName = res.category.name;
        if (res.alreadyExisted) {
          alert(`La categoría "${finalName}" ya existe (se evitó el duplicado y quedó seleccionada).`);
        }
      } else {
        const targetKey = normalizeCategoryKey(formatted);
        const dup = categories.find((c) => normalizeCategoryKey(c) === targetKey);
        if (dup) {
          finalName = dup;
          alert(`La categoría "${finalName}" ya existe (se evitó el duplicado y quedó seleccionada).`);
        }
      }

      if (!categories.some((c) => normalizeCategoryKey(c) === normalizeCategoryKey(finalName))) {
        setCategories((prev) => [...prev, finalName].sort((a, b) => a.localeCompare(b, "es")));
      }
      setFormCategory(finalName);
      setNewCategoryName("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al crear categoría";
      alert("Error: " + msg);
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete || !canDelete) return;
    const targetKey = normalizeCategoryKey(categoryToDelete);
    const inStockCount = items.filter(
      (p) => normalizeCategoryKey(p.cat) === targetKey && p.stock > 0
    ).length;

    if (inStockCount > 0) {
      alert(
        `No se puede eliminar la categoría "${categoryToDelete}" porque tiene ${inStockCount} producto(s) en existencia.`
      );
      setCategoryToDelete(null);
      return;
    }

    setIsDeletingCategory(true);
    try {
      if (isDbConnected) {
        await deleteCategory(categoryToDelete);
      }
      setCategories((prev) => prev.filter((c) => c !== categoryToDelete));
      if (categoryFilter === categoryToDelete) {
        setCategoryFilter("all");
      }
      if (formCategory === categoryToDelete) {
        setFormCategory("");
      }
      setCategoryToDelete(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "No se pudo eliminar la categoría";
      alert("Error: " + msg);
      setCategoryToDelete(null);
    } finally {
      setIsDeletingCategory(false);
    }
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setCategoryFilter("all");
    setStatusFilter("all");
    setConditionFilter("all");
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete || !canDelete) return;
    setIsDeleting(true);
    try {
      if (isDbConnected && itemToDelete.id) {
        await deleteProduct(itemToDelete.id);
      }
      setItems((prev) =>
        prev.filter((p) =>
          itemToDelete.id ? p.id !== itemToDelete.id : p.sku !== itemToDelete.sku
        )
      );
      if (previewItem && previewItem.sku === itemToDelete.sku) {
        setPreviewItem(null);
      }
      setItemToDelete(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `No se pudo eliminar ${isTool ? "la herramienta" : "el producto"}`;
      alert("Error: " + msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // En Productos, ocultar la categoría reservada "Herramienta(s)" en los selectores
  const visibleCategories = isTool
    ? categories
    : categories.filter((c) => !isReservedToolsCategory(c));

  const hasActiveFilters =
    searchTerm !== "" || categoryFilter !== "all" || statusFilter !== "all" || conditionFilter !== "all";

  const filteredData = items.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      categoryFilter === "all" || item.cat.toLowerCase() === categoryFilter.toLowerCase();

    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    const matchesCondition = conditionFilter === "all" || item.condition === conditionFilter;

    return matchesSearch && matchesCategory && matchesStatus && matchesCondition;
  });

  const handleExportCSV = () => {
    const headers = [singular, "SKU", "Categoría", "Estado físico", "Stock", "Prestados"];

    const rows = filteredData.map((item) => [
      item.name,
      item.sku,
      item.cat,
      CONDITION_META[item.condition]?.label || "Bueno",
      item.stock,
      item.loaned,
    ]);

    const escapeCell = (value: string | number) => `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCell).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `${isTool ? "herramientas" : "inventario"}_${new Date().toLocaleDateString().replace(/\//g, "-")}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!authLoading && !isAdmin && !canAccess("inventory")) {
    return (
      <AccessDenied
        title={`Acceso Restringido a ${plural}`}
        message={`El Administrador no te ha otorgado permisos para ver o modificar el catálogo de ${plural.toLowerCase()}.`}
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
            <span className="text-[#292522] font-medium">{plural}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#292522]">
              {isTool ? "Herramientas y Equipos" : "Inventario General"}
            </h1>
          </div>
          <p className="text-[#59321F]/80 mt-1">
            {isTool
              ? "Administra herramientas, su estado físico, préstamos y disponibilidad en tiempo real."
              : "Gestiona todos los productos, estado físico, préstamos y existencias en tiempo real."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {!isTool && (
            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-[#D9C2A3]/30 border border-[#D9C2A3] text-[#292522] rounded-lg text-sm font-medium transition-all cursor-pointer"
            >
              <Tag className="w-4 h-4 text-[#A96F3F]" />
              Categorías
            </button>
          )}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-[#D9C2A3]/30 border border-[#D9C2A3] text-[#292522] rounded-lg text-sm font-medium transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#59321F]" />
            Exportar
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-sm font-semibold transition-all shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {isTool ? "Nueva Herramienta" : "Nuevo Producto"}
          </button>
        </div>
      </header>

      {/* Toolbar (Search & Filters) */}
      <div className="bg-white/90 border border-[#D9C2A3] rounded-2xl p-4 mb-4 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3 shadow-sm">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A96F3F]" />
          <input
            type="text"
            placeholder="Buscar por nombre o SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#F8F3EB] border border-[#D9C2A3] text-[#292522] rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 focus:border-[#A96F3F] placeholder:text-[#292522]/45"
          />
        </div>

        {/* Dropdowns & Reset */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Categoría Filter (solo en Productos) */}
          {!isTool && (
            <div className="relative flex items-center min-w-[160px]">
              <Filter className="absolute left-3 w-4 h-4 text-[#A96F3F] pointer-events-none" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full bg-[#F8F3EB] border border-[#D9C2A3] text-[#292522] text-sm rounded-lg pl-9 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 appearance-none cursor-pointer hover:border-[#A96F3F] transition-colors"
              >
                <option value="all" className="bg-[#F8F3EB] text-[#292522]">
                  Todas las categorías
                </option>
                {visibleCategories.map((c) => (
                  <option key={c} value={c} className="bg-[#F8F3EB] text-[#292522]">
                    {c}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 w-4 h-4 text-[#59321F]/60 pointer-events-none" />
            </div>
          )}

          {/* Condición física Filter */}
          <div className="relative flex items-center min-w-[165px]">
            <ShieldCheck className="absolute left-3 w-4 h-4 text-[#A96F3F] pointer-events-none" />
            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="w-full bg-[#F8F3EB] border border-[#D9C2A3] text-[#292522] text-sm rounded-lg pl-9 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 appearance-none cursor-pointer hover:border-[#A96F3F] transition-colors"
            >
              <option value="all" className="bg-[#F8F3EB] text-[#292522]">
                Toda condición física
              </option>
              {(Object.keys(CONDITION_META) as ItemCondition[]).map((key) => (
                <option key={key} value={key} className="bg-[#F8F3EB] text-[#292522]">
                  {CONDITION_META[key].label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 w-4 h-4 text-[#59321F]/60 pointer-events-none" />
          </div>

          {/* Stock Status Filter */}
          <div className="relative flex items-center min-w-[165px]">
            <div
              className={`w-2.5 h-2.5 rounded-full absolute left-3 pointer-events-none ${statusFilter === "ok"
                ? "bg-emerald-600"
                : statusFilter === "warning"
                  ? "bg-amber-600"
                  : statusFilter === "danger"
                    ? "bg-red-600"
                    : "bg-[#A96F3F]"
                }`}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-[#F8F3EB] border border-[#D9C2A3] text-[#292522] text-sm rounded-lg pl-8 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 appearance-none cursor-pointer hover:border-[#A96F3F] transition-colors"
            >
              <option value="all" className="bg-[#F8F3EB] text-[#292522]">
                Todo stock
              </option>
              <option value="ok" className="bg-[#F8F3EB] text-emerald-800">
                Disponible (Stock ≥ 5)
              </option>
              <option value="warning" className="bg-[#F8F3EB] text-amber-800">
                Stock Bajo (&lt; 5)
              </option>
              <option value="danger" className="bg-[#F8F3EB] text-red-800">
                Agotado (0)
              </option>
            </select>
            <ChevronDown className="absolute right-2.5 w-4 h-4 text-[#59321F]/60 pointer-events-none" />
          </div>

          {/* Limpiar filtros */}
          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="flex items-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg text-xs font-medium text-red-700 transition-colors cursor-pointer"
              title="Restablecer filtros"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter status counter */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between text-xs text-[#59321F]/80 px-1 mb-3">
          <span>
            Mostrando <strong className="text-[#292522]">{filteredData.length}</strong> de{" "}
            <strong className="text-[#292522]">{items.length}</strong> {plural.toLowerCase()}
          </span>
          <button
            onClick={handleClearFilters}
            className="text-[#59321F] hover:text-[#A96F3F] hover:underline flex items-center gap-1 font-medium"
          >
            <RotateCcw className="w-3 h-3" /> Restablecer filtros
          </button>
        </div>
      )}

      {/* DataTable */}
      <div className="bg-white/95 border border-[#D9C2A3] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[780px]">
            <thead className="bg-[#D9C2A3]/30 border-b border-[#D9C2A3] text-[#59321F] font-semibold">
              <tr>
                <th className="px-6 py-4">{singular}</th>
                <th className="px-6 py-4">SKU</th>
                {!isTool && <th className="px-6 py-4">Categoría</th>}
                <th className="px-6 py-4 text-center">Estado físico</th>
                <th className="px-6 py-4 text-center">Stock</th>
                <th className="px-6 py-4 text-center">Prestados</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9C2A3]/50">
              {loading ? (
                <tr>
                  <td colSpan={isTool ? 6 : 7} className="px-6 py-12 text-center text-[#59321F]">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin text-[#A96F3F]" />
                      <span>Cargando {plural.toLowerCase()} de la base de datos...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={isTool ? 6 : 7} className="px-6 py-12 text-center text-[#59321F]/70">
                    {hasActiveFilters ? (
                      <div className="flex flex-col items-center gap-2">
                        <p>No se encontraron registros que coincidan con los filtros aplicados.</p>
                        <button
                          onClick={handleClearFilters}
                          className="text-xs text-[#59321F] hover:text-[#A96F3F] hover:underline flex items-center gap-1 font-medium"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Limpiar filtros de búsqueda
                        </button>
                      </div>
                    ) : (
                      `No hay ${plural.toLowerCase()} registrados aún. Da clic en "${isTool ? "Nueva Herramienta" : "Nuevo Producto"}" para registrar ${isTool ? "una" : "uno"}.`
                    )}
                  </td>
                </tr>
              ) : (
                filteredData.map((item, i) => {
                  const cond = CONDITION_META[item.condition] || CONDITION_META.bueno;
                  return (
                    <tr
                      key={item.id || i}
                      onClick={() => setPreviewItem(item)}
                      className="hover:bg-[#F8F3EB] transition-colors group cursor-pointer"
                    >
                      <td className="px-6 py-4 font-medium flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-[#F8F3EB] border border-[#D9C2A3] flex items-center justify-center overflow-hidden shrink-0">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <TitleIcon className="w-5 h-5 text-[#A96F3F]" />
                          )}
                        </div>
                        <div>
                          <span className="font-semibold text-[#292522] group-hover:text-[#59321F] transition-colors">
                            {item.name}
                          </span>
                          <p className="text-xs text-[#59321F]/60 sm:hidden">SKU: {item.sku}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[#59321F]/80 font-mono text-xs">{item.sku}</td>
                      {!isTool && (
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full bg-[#D9C2A3]/40 text-xs text-[#59321F] font-medium">
                            {item.cat}
                          </span>
                        </td>
                      )}
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium border ${cond.badgeClass}`}
                        >
                          {cond.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`font-bold ${item.stock === 0
                            ? "text-red-600"
                            : item.stock < 5
                              ? "text-amber-600"
                              : "text-emerald-700"
                            }`}
                        >
                          {item.stock}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center text-[#59321F]/80">{item.loaned}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewItem(item);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#59321F] hover:text-[#F8F3EB] bg-[#D9C2A3]/30 hover:bg-[#59321F] border border-[#D9C2A3] rounded-lg transition-all cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Vista previa</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(item);
                            }}
                            className="p-1.5 text-[#59321F] hover:text-[#F8F3EB] bg-[#F8F3EB] hover:bg-[#A96F3F] border border-[#D9C2A3] rounded-lg transition-all cursor-pointer"
                            title={`Editar ${singular.toLowerCase()} o ajustar stock`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setItemToDelete(item);
                              }}
                              className="p-1.5 text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 rounded-lg transition-all cursor-pointer"
                              title={`Eliminar ${singular.toLowerCase()}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden text-[#292522]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-[#D9C2A3] flex justify-between items-center bg-white/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#59321F] flex items-center justify-center text-[#F8F3EB]">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#292522]">Vista Previa de {singular}</h2>
                  <p className="text-xs text-[#59321F]/70">Ficha técnica, estado físico y existencias</p>
                </div>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="p-2 text-[#59321F]/60 hover:text-[#292522] rounded-xl hover:bg-[#D9C2A3]/40 transition-colors"
                title="Cerrar vista previa"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="w-full sm:w-52 sm:h-52 aspect-square rounded-2xl bg-white border border-[#D9C2A3] flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                  {previewItem.image_url ? (
                    <img
                      src={previewItem.image_url}
                      alt={previewItem.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-[#A96F3F]/60 gap-2 p-4 text-center">
                      <TitleIcon className="w-14 h-14" />
                      <span className="text-xs text-[#59321F]/60">Sin fotografía registrada</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-3 w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    {!isTool && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#D9C2A3]/50 text-[#59321F] border border-[#D9C2A3] flex items-center gap-1.5">
                        <Tag className="w-3 h-3 text-[#A96F3F]" />
                        {previewItem.cat}
                      </span>
                    )}

                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${(CONDITION_META[previewItem.condition] || CONDITION_META.bueno).badgeClass
                        }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {(CONDITION_META[previewItem.condition] || CONDITION_META.bueno).label}
                    </span>

                    {previewItem.status === "ok" && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3" />
                        Disponible
                      </span>
                    )}
                    {previewItem.status === "warning" && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-3 h-3" />
                        Stock Bajo (&lt; {previewItem.lowStockThreshold || 5})
                      </span>
                    )}
                    {previewItem.status === "danger" && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-300 flex items-center gap-1.5">
                        <XCircle className="w-3 h-3" />
                        Agotado
                      </span>
                    )}
                  </div>

                  <h3 className="text-2xl font-bold tracking-tight text-[#292522]">{previewItem.name}</h3>

                  <div className="flex items-center gap-2 text-xs text-[#59321F] bg-white px-3 py-2 rounded-xl border border-[#D9C2A3] w-fit">
                    <Hash className="w-3.5 h-3.5 text-[#A96F3F]" />
                    <span className="font-mono">SKU: {previewItem.sku}</span>
                  </div>

                  {previewItem.created_at && (
                    <div className="flex items-center gap-2 text-xs text-[#59321F]/70">
                      <Calendar className="w-3.5 h-3.5 text-[#A96F3F]" />
                      <span>
                        Registrado el{" "}
                        {new Date(previewItem.created_at).toLocaleDateString("es-MX", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Stock Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-white border border-[#D9C2A3]">
                  <span className="text-xs text-[#59321F]/70 block mb-1">Disponibles en Almacén</span>
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`text-2xl font-extrabold ${previewItem.stock === 0
                        ? "text-red-600"
                        : previewItem.stock < 5
                          ? "text-amber-600"
                          : "text-emerald-700"
                        }`}
                    >
                      {previewItem.stock}
                    </span>
                    <span className="text-xs text-[#59321F]/60">unidades</span>
                  </div>
                  <p className="text-[11px] text-[#59321F]/60 mt-1">Listos para entrega inmediata</p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#D9C2A3]">
                  <span className="text-xs text-[#59321F]/70 block mb-1">En Préstamo Activo</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-[#A96F3F]">
                      {previewItem.loaned}
                    </span>
                    <span className="text-xs text-[#59321F]/60">unidades</span>
                  </div>
                  <p className="text-[11px] text-[#59321F]/60 mt-1">En manos de colaboradores</p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#D9C2A3]">
                  <span className="text-xs text-[#59321F]/70 block mb-1">Inventario Total</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-[#292522]">
                      {previewItem.stock + previewItem.loaned}
                    </span>
                    <span className="text-xs text-[#59321F]/60">unidades</span>
                  </div>
                  <p className="text-[11px] text-[#59321F]/60 mt-1">Suma en almacén + préstamos</p>
                </div>
              </div>

              {/* Additional Technical Details */}
              <div className="rounded-2xl bg-white/80 border border-[#D9C2A3] p-4 space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#D9C2A3]/50">
                  <span className="text-[#59321F]/70">ID de Sistema</span>
                  <span className="font-mono text-[#292522]">{previewItem.id || "N/A (Local)"}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#D9C2A3]/50">
                  <span className="text-[#59321F]/70">Estado Físico</span>
                  <span className="text-[#292522] font-semibold">
                    {(CONDITION_META[previewItem.condition] || CONDITION_META.bueno).label}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#D9C2A3]/50">
                  <span className="text-[#59321F]/70">Umbral Mínimo Recomendado</span>
                  <span className="text-[#292522] font-medium">
                    {previewItem.lowStockThreshold || 5} unidades
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#59321F]/70">Estado de Suministro</span>
                  <span className="text-[#292522] font-medium">
                    {previewItem.stock === 0
                      ? "Sin inventario disponible para entrega"
                      : previewItem.stock < 5
                        ? "Reabastecimiento urgente recomendado"
                        : "Nivel óptimo de almacenamiento"}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[#D9C2A3] bg-white/50 flex justify-between items-center gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(previewItem)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#59321F] hover:text-[#F8F3EB] bg-[#D9C2A3]/40 hover:bg-[#A96F3F] border border-[#D9C2A3] rounded-xl transition-colors cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  Editar / Stock
                </button>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setItemToDelete(previewItem)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-red-700 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Eliminar
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="px-5 py-2.5 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-xl text-sm font-semibold transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmación de eliminación */}
      <ConfirmDeleteModal
        open={Boolean(itemToDelete)}
        title={`Eliminar ${singular}`}
        itemLabel={itemToDelete ? `${itemToDelete.name} (SKU: ${itemToDelete.sku})` : ""}
        description={`¿Seguro que deseas eliminar ${isTool ? "esta herramienta" : "este producto"} del inventario?`}
        warning={
          itemToDelete && itemToDelete.loaned > 0
            ? `Tiene ${itemToDelete.loaned} unidad(es) prestadas. Al eliminarlo también se borrarán sus préstamos y consumos registrados.`
            : "También se eliminará su historial de préstamos y consumos asociados."
        }
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setItemToDelete(null)}
      />

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm">
          <div className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-[#292522]">
            <div className="p-6 border-b border-[#D9C2A3] flex justify-between items-start bg-white/60">
              <div>
                <h2 className="text-xl font-bold text-[#292522]">
                  {editingItem
                    ? `Editar ${singular} / Ajustar Stock`
                    : isTool
                      ? "Registrar Nueva Herramienta"
                      : "Registrar Nuevo Producto"}
                </h2>
                <p className="text-sm text-[#59321F]/70">
                  {isDbConnected
                    ? "Se guardará directamente en tu base de datos de Supabase."
                    : "Modo local: configura tus credenciales para persistir en Supabase."}
                </p>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingItem(null);
                }}
                className="text-[#59321F]/60 hover:text-[#292522]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem}>
              <div className="p-6 space-y-4 max-h-[72vh] overflow-y-auto">
                <div>
                  <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                    Nombre {isTool ? "de la Herramienta" : "del Producto"} *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 focus:border-[#A96F3F]"
                    placeholder={isTool ? "Ej. Taladro Inalámbrico Bosch 18V" : "Ej. Cámara Canon EOS R5"}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                      SKU / Código
                    </label>
                    <input
                      type="text"
                      value={formSku}
                      onChange={(e) => setFormSku(e.target.value)}
                      className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 focus:border-[#A96F3F]"
                      placeholder="SIN CODIGO o fecha"
                    />
                    <div className="flex gap-1.5 mt-1.5">
                      <button
                        type="button"
                        onClick={() => setFormSku("SIN CODIGO")}
                        className="px-2 py-0.5 text-[11px] font-medium rounded bg-[#D9C2A3]/40 hover:bg-[#59321F] text-[#59321F] hover:text-[#F8F3EB] border border-[#D9C2A3] transition-colors cursor-pointer"
                      >
                        Sin código
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const now = new Date();
                          const dd = String(now.getDate()).padStart(2, "0");
                          const mm = String(now.getMonth() + 1).padStart(2, "0");
                          const yyyy = now.getFullYear();
                          setFormSku(`${dd}/${mm}/${yyyy}`);
                        }}
                        className="px-2 py-0.5 text-[11px] font-medium rounded bg-[#D9C2A3]/40 hover:bg-[#A96F3F] text-[#59321F] hover:text-[#F8F3EB] border border-[#D9C2A3] transition-colors cursor-pointer"
                      >
                        Fecha de hoy
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                      {editingItem ? "Stock en Almacén" : "Stock Inicial"}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formStock}
                      onChange={(e) => setFormStock(e.target.value.replace(/^0+(?=\d)/, ""))}
                      className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 focus:border-[#A96F3F]"
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {formItemType === "product" && (
                    <div>
                      <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                        Categoría *
                      </label>
                      <div className="flex gap-2">
                        <select
                          required
                          value={formCategory}
                          onChange={(e) => setFormCategory(e.target.value)}
                          className="flex-1 bg-white border border-[#D9C2A3] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 text-[#292522] appearance-none"
                        >
                          <option value="" disabled className="text-[#59321F]/50">
                            Selecciona...
                          </option>
                          {visibleCategories.map((c) => (
                            <option key={c} value={c} className="bg-[#F8F3EB] text-[#292522]">
                              {c}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setIsCategoryModalOpen(true)}
                          className="px-2.5 py-2 bg-[#D9C2A3]/40 text-[#59321F] hover:bg-[#A96F3F] hover:text-[#F8F3EB] border border-[#D9C2A3] rounded-lg transition-colors flex items-center text-sm font-medium cursor-pointer"
                          title="Nueva categoría"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                  <div className={formItemType === "product" ? "" : "sm:col-span-2"}>
                    <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                      Estado físico *
                    </label>
                    <select
                      required
                      value={formCondition}
                      onChange={(e) => setFormCondition(e.target.value as ItemCondition)}
                      className="w-full bg-white border border-[#D9C2A3] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 text-[#292522]"
                    >
                      {(Object.keys(CONDITION_META) as ItemCondition[]).map((key) => (
                        <option key={key} value={key} className="bg-[#F8F3EB] text-[#292522]">
                          {CONDITION_META[key].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {editingItem && (
                  <div>
                    <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                      Apartado (Mover entre Productos y Herramientas)
                    </label>
                    <select
                      value={formItemType}
                      onChange={(e) => {
                        const nextType = e.target.value as ItemType;
                        setFormItemType(nextType);
                        // Al pasar a Producto, obligar a elegir una categoría válida
                        if (nextType === "product" && isReservedToolsCategory(formCategory)) {
                          setFormCategory("");
                        }
                      }}
                      className="w-full bg-white border border-[#D9C2A3] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 text-[#292522]"
                    >
                      <option value="product" className="bg-[#F8F3EB] text-[#292522]">
                        Producto (Inventario General)
                      </option>
                      <option value="tool" className="bg-[#F8F3EB] text-[#292522]">
                        Herramienta (Herramientas y Equipos)
                      </option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                    Fotografía {isTool ? "de la Herramienta" : "del Producto"}
                  </label>
                  <div className="flex items-center gap-4">
                    <div className="relative shrink-0 w-24 h-24 rounded-xl border-2 border-dashed border-[#D9C2A3] bg-white flex items-center justify-center overflow-hidden">
                      {itemImage ? (
                        <img
                          src={itemImage}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-[#A96F3F]/60" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex gap-2 mb-2 w-full">
                        <button
                          type="button"
                          onClick={startCamera}
                          className="cursor-pointer flex-1 flex items-center justify-center gap-2 px-3 py-2.5 bg-[#59321F] hover:bg-[#A96F3F] rounded-lg text-sm font-medium transition-all text-[#F8F3EB]"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Cámara</span>
                        </button>
                        <label className="cursor-pointer flex-1 flex items-center justify-center gap-2 px-3 py-2.5 bg-white hover:bg-[#D9C2A3]/30 border border-[#D9C2A3] rounded-lg text-sm font-medium transition-all text-[#59321F]">
                          <ImageIcon className="w-4 h-4" />
                          <span>Subir</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleImageUpload}
                          />
                        </label>
                      </div>
                      <p className="text-xs text-[#59321F]/60 text-center">
                        JPG, PNG. Recomendado formato cuadrado.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-[#D9C2A3] bg-white/50 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingItem(null);
                    setItemImage(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-[#59321F] hover:text-[#292522] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingItem}
                  className="px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSavingItem && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {isSavingItem
                      ? "Guardando..."
                      : editingItem
                        ? "Guardar Cambios"
                        : `Guardar ${singular}`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Modal (Crear y Gestionar Categorías) */}
      {isCategoryModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm"
          onClick={() => setIsCategoryModalOpen(false)}
        >
          <div
            className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden text-[#292522]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-[#D9C2A3] flex justify-between items-center bg-white/60">
              <div>
                <h2 className="text-lg font-bold">Gestionar Categorías</h2>
                <p className="text-xs text-[#59321F]/70">
                  {canDelete
                    ? "Crea nuevas categorías o elimina las que ya no utilices."
                    : "Crea nuevas categorías para organizar tu inventario."}
                </p>
              </div>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-[#59321F]/60 hover:text-[#292522]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="p-6 border-b border-[#D9C2A3] bg-white/40">
              <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                Nueva Categoría
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="flex-1 bg-white border border-[#D9C2A3] text-[#292522] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 focus:border-[#A96F3F]"
                  placeholder={isTool ? "Ej. Eléctricas / Manuales" : "Ej. Papelería / Electrónica"}
                />
                <button
                  type="submit"
                  disabled={isSavingCategory}
                  className="px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSavingCategory ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  <span>Crear</span>
                </button>
              </div>
              {newCategoryName.trim() && (
                <p className="text-[11px] text-[#59321F]/75 mt-1.5">
                  {!isTool && isReservedToolsCategory(newCategoryName) ? (
                    <span className="text-red-700 font-medium">
                      Categoría reservada: usa el apartado de Herramientas.
                    </span>
                  ) : (
                    <>
                      Se guardará como:{" "}
                      <strong className="text-[#292522]">{formatCategoryName(newCategoryName)}</strong>
                    </>
                  )}
                </p>
              )}
            </form>

            <div className="p-6 max-h-64 overflow-y-auto space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#59321F]/70 mb-2">
                Categorías registradas ({categories.length})
              </p>
              {categories.length === 0 ? (
                <p className="text-xs text-[#59321F]/60 italic py-4 text-center">
                  No hay categorías registradas todavía.
                </p>
              ) : (
                categories.map((cat) => {
                  const targetKey = normalizeCategoryKey(cat);
                  const inStockCount = items.filter(
                    (p) => normalizeCategoryKey(p.cat) === targetKey && p.stock > 0
                  ).length;
                  const hasStock = inStockCount > 0;

                  return (
                    <div
                      key={cat}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-[#D9C2A3]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Tag className="w-3.5 h-3.5 text-[#A96F3F] shrink-0" />
                        <span className="text-sm font-medium text-[#292522] truncate">{cat}</span>
                        {hasStock && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#D9C2A3]/40 text-[#59321F] border border-[#D9C2A3] shrink-0">
                            {inStockCount} en existencia
                          </span>
                        )}
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          disabled={hasStock}
                          onClick={() => setCategoryToDelete(cat)}
                          className="p-1.5 text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 rounded-lg transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-red-50 disabled:hover:text-red-600"
                          title={
                            hasStock
                              ? `No se puede eliminar: hay ${inStockCount} producto(s) en existencia`
                              : `Eliminar categoría "${cat}"`
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 border-t border-[#D9C2A3] bg-white/50 flex justify-end">
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-sm font-semibold transition-colors cursor-pointer"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmación de eliminación de categoría */}
      <ConfirmDeleteModal
        open={Boolean(categoryToDelete)}
        title="Eliminar Categoría"
        itemLabel={categoryToDelete || ""}
        description="¿Seguro que deseas eliminar esta categoría del catálogo?"
        warning="Los productos o herramientas existentes no se borrarán, pero esta categoría ya no aparecerá en el menú desplegable."
        loading={isDeletingCategory}
        onConfirm={handleConfirmDeleteCategory}
        onCancel={() => setCategoryToDelete(null)}
      />

      {/* Camera Viewfinder Modal */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
          <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/50">
              <h2 className="text-lg font-bold text-white">Capturar Fotografía</h2>
              <button
                onClick={stopCamera}
                className="p-2 text-zinc-400 hover:text-white rounded-full hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative aspect-video bg-black flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-contain"
              ></video>
              <div className="absolute inset-0 pointer-events-none border-[40px] border-black/40"></div>
              <div className="absolute inset-0 pointer-events-none border-2 border-white/20 m-[40px] rounded-xl border-dashed"></div>
            </div>
            <div className="p-6 border-t border-white/10 bg-zinc-900/50 flex justify-center">
              <button
                onClick={capturePhoto}
                className="flex items-center gap-2 px-8 py-3 bg-[#A96F3F] hover:bg-[#59321F] text-[#F8F3EB] rounded-full text-sm font-bold transition-all shadow-lg hover:scale-105 cursor-pointer"
              >
                <Camera className="w-5 h-5" />
                Tomar Fotografía
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
