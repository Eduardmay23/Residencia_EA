"use client";

import { useState, useRef, useEffect } from "react";
import {
  Package2,
  Search,
  Filter,
  Plus,
  Download,
  Camera,
  Image as ImageIcon,
  X,
  Database,
  AlertCircle,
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
} from "lucide-react";
import Link from "next/link";
import { getProducts, createProduct, updateProduct, deleteProduct } from "@/lib/services/products";
import { getCategories, createCategory } from "@/lib/services/categories";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";
import AccessDenied from "@/components/AccessDenied";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

interface ProductItem {
  id?: string;
  name: string;
  sku: string;
  cat: string;
  stock: number;
  loaned: number;
  lowStockThreshold?: number;
  status: "ok" | "warning" | "danger";
  image_url?: string | null;
  created_at?: string;
}

export default function Productos() {
  const { profile, user, isAdmin, canAccess, canDelete, loading: authLoading } = useAuth();
  const actorName = profile?.full_name || user?.email || "Usuario";
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modals
  const [previewProduct, setPreviewProduct] = useState<ProductItem | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [productToDelete, setProductToDelete] = useState<ProductItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [productImage, setProductImage] = useState<string | null>(null);

  // Form states for new product
  const [formName, setFormName] = useState("");
  const [formSku, setFormSku] = useState("");
  const [formStock, setFormStock] = useState<string>("");
  const [formCategory, setFormCategory] = useState("");
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  // Form state for new category
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isSavingCategory, setIsSavingCategory] = useState(false);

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
          const [dbProducts, dbCategories] = await Promise.all([
            getProducts(),
            getCategories(),
          ]);

          setProducts(
            dbProducts.map((p) => ({
              id: p.id,
              name: p.name,
              sku: p.sku,
              cat: p.category,
              stock: p.stock,
              loaned: p.loaned,
              lowStockThreshold: p.lowStockThreshold,
              image_url: p.image_url,
              created_at: p.created_at,
              status: p.stock === 0 ? "danger" : p.stock < (p.lowStockThreshold || 5) ? "warning" : "ok",
            }))
          );

          const uniqueCategories = Array.from(
            new Set([
              ...dbCategories.map((c) => c.name),
              ...dbProducts.map((p) => p.category).filter(Boolean),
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
  }, []);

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
        setProductImage(canvas.toDataURL("image/jpeg"));
        stopCamera();
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProductImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormName("");
    setFormSku("");
    setFormStock("");
    setFormCategory("");
    setProductImage(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: ProductItem) => {
    setEditingProduct(item);
    setFormName(item.name);
    setFormSku(item.sku);
    setFormStock(String(item.stock));
    setFormCategory(item.cat);
    setProductImage(item.image_url || null);
    setPreviewProduct(null);
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formSku.trim() || !formCategory) {
      alert("Por favor completa el nombre, SKU y categoría.");
      return;
    }

    setIsSavingProduct(true);
    try {
      if (editingProduct) {
        if (isDbConnected && editingProduct.id) {
          const updated = await updateProduct(editingProduct.id, {
            name: formName.trim(),
            sku: formSku.trim(),
            category_name: formCategory,
            stock: Number(formStock) || 0,
            image_url: productImage,
            updatedBy: actorName,
          });
          if (updated) {
            setProducts((prev) =>
              prev.map((p) =>
                p.id === editingProduct.id
                  ? {
                      id: updated.id,
                      name: updated.name,
                      sku: updated.sku,
                      cat: updated.category,
                      stock: updated.stock,
                      loaned: updated.loaned,
                      lowStockThreshold: updated.lowStockThreshold,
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
        } else {
          const newStock = Number(formStock) || 0;
          setProducts((prev) =>
            prev.map((p) =>
              p.sku === editingProduct.sku
                ? {
                    ...p,
                    name: formName.trim(),
                    sku: formSku.trim(),
                    cat: formCategory,
                    stock: newStock,
                    image_url: productImage,
                    status: newStock === 0 ? "danger" : newStock < 5 ? "warning" : "ok",
                  }
                : p
            )
          );
        }
      } else if (isDbConnected) {
        const created = await createProduct({
          name: formName.trim(),
          sku: formSku.trim(),
          category_name: formCategory,
          stock: Number(formStock) || 0,
          image_url: productImage,
          createdBy: actorName,
        });

        if (created) {
          setProducts((prev) => [
            {
              id: created.id,
              name: created.name,
              sku: created.sku,
              cat: created.category,
              stock: created.stock,
              loaned: created.loaned,
              lowStockThreshold: created.lowStockThreshold,
              image_url: created.image_url,
              created_at: created.created_at,
              status: created.stock === 0 ? "danger" : created.stock < 5 ? "warning" : "ok",
            },
            ...prev,
          ]);
        }
      } else {
        // Modo local/fallback
        const newLocalItem: ProductItem = {
          name: formName.trim(),
          sku: formSku.trim(),
          cat: formCategory,
          stock: Number(formStock) || 0,
          loaned: 0,
          lowStockThreshold: 5,
          image_url: productImage,
          created_at: new Date().toISOString(),
          status: Number(formStock) === 0 ? "danger" : Number(formStock) < 5 ? "warning" : "ok",
        };
        setProducts((prev) => [newLocalItem, ...prev]);
      }

      // Limpiar formulario y cerrar
      setEditingProduct(null);
      setFormName("");
      setFormSku("");
      setFormStock("");
      setFormCategory("");
      setProductImage(null);
      setIsModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al guardar producto";
      alert("Error: " + msg);
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCategoryName.trim();
    if (!name) return;

    setIsSavingCategory(true);
    try {
      if (isDbConnected) {
        await createCategory(name);
      }
      if (!categories.includes(name)) {
        setCategories((prev) => [...prev, name]);
      }
      setFormCategory(name);
      setNewCategoryName("");
      setIsCategoryModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al crear categoría";
      alert("Error: " + msg);
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setCategoryFilter("all");
    setStatusFilter("all");
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete || !canDelete) return;
    setIsDeleting(true);
    try {
      if (isDbConnected && productToDelete.id) {
        await deleteProduct(productToDelete.id);
      }
      setProducts((prev) =>
        prev.filter((p) =>
          productToDelete.id ? p.id !== productToDelete.id : p.sku !== productToDelete.sku
        )
      );
      if (previewProduct && previewProduct.sku === productToDelete.sku) {
        setPreviewProduct(null);
      }
      setProductToDelete(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "No se pudo eliminar el producto";
      alert("Error: " + msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const hasActiveFilters = searchTerm !== "" || categoryFilter !== "all" || statusFilter !== "all";

  const filteredData = products.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      categoryFilter === "all" || item.cat.toLowerCase() === categoryFilter.toLowerCase();

    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleExportCSV = () => {
    const headers = ["Producto", "SKU", "Categoría", "Stock", "Prestados"];

    const rows = filteredData.map((item) => [
      item.name,
      item.sku,
      item.cat,
      item.stock,
      item.loaned,
    ]);

    // Encerrar cada valor entre comillas y escapar comillas internas
    const escapeCell = (value: string | number) => `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCell).join(","))
      .join("\r\n");

    // "\uFEFF" (BOM) indica a Excel que el archivo es UTF-8 y así muestra bien acentos y la Ñ
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `inventario_${new Date().toLocaleDateString().replace(/\//g, "-")}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!authLoading && !isAdmin && !canAccess("inventory")) {
    return (
      <AccessDenied
        title="Acceso Restringido a Inventario"
        message="El Administrador no te ha otorgado permisos para ver o modificar el catálogo de productos."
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
            <span className="text-[#292522] font-medium">Productos</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#292522]">Inventario General</h1>
            {isDbConnected ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-300">
                <Database className="w-3 h-3" /> Supabase Conectado
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#D9C2A3]/50 text-[#59321F] border border-[#A96F3F]/40">
                <AlertCircle className="w-3 h-3" /> Credenciales pendientes en .env.local
              </span>
            )}
          </div>
          <p className="text-[#59321F]/80 mt-1">Gestiona todos los productos, préstamos y existencias en tiempo real.</p>
        </div>

        <div className="flex gap-3">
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
            Nuevo Producto
          </button>
        </div>
      </header>

      {/* Toolbar (Search & Filters) */}
      <div className="bg-white/90 border border-[#D9C2A3] rounded-2xl p-4 mb-4 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 shadow-sm">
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
          {/* Categoría Filter */}
          <div className="relative flex items-center min-w-[170px]">
            <Filter className="absolute left-3 w-4 h-4 text-[#A96F3F] pointer-events-none" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full bg-[#F8F3EB] border border-[#D9C2A3] text-[#292522] text-sm rounded-lg pl-9 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 appearance-none cursor-pointer hover:border-[#A96F3F] transition-colors"
            >
              <option value="all" className="bg-[#F8F3EB] text-[#292522]">
                Todas las categorías
              </option>
              {categories.map((c) => (
                <option key={c} value={c} className="bg-[#F8F3EB] text-[#292522]">
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 w-4 h-4 text-[#59321F]/60 pointer-events-none" />
          </div>

          {/* Estado Filter */}
          <div className="relative flex items-center min-w-[170px]">
            <div
              className={`w-2.5 h-2.5 rounded-full absolute left-3 pointer-events-none ${
                statusFilter === "ok"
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
                Todos los estados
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
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter status counter */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between text-xs text-[#59321F]/80 px-1 mb-3">
          <span>
            Mostrando <strong className="text-[#292522]">{filteredData.length}</strong> de{" "}
            <strong className="text-[#292522]">{products.length}</strong> productos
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
          <table className="w-full text-sm text-left min-w-[680px]">
          <thead className="bg-[#D9C2A3]/30 border-b border-[#D9C2A3] text-[#59321F] font-semibold">
            <tr>
              <th className="px-6 py-4">Producto</th>
              <th className="px-6 py-4">SKU</th>
              <th className="px-6 py-4">Categoría</th>
              <th className="px-6 py-4 text-center">Stock</th>
              <th className="px-6 py-4 text-center">Prestados</th>
              <th className="px-6 py-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D9C2A3]/50">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-[#59321F]">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-[#A96F3F]" />
                    <span>Cargando productos de la base de datos...</span>
                  </div>
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-[#59321F]/70">
                  {hasActiveFilters ? (
                    <div className="flex flex-col items-center gap-2">
                      <p>No se encontraron productos que coincidan con los filtros aplicados.</p>
                      <button
                        onClick={handleClearFilters}
                        className="text-xs text-[#59321F] hover:text-[#A96F3F] hover:underline flex items-center gap-1 font-medium"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Limpiar filtros de búsqueda
                      </button>
                    </div>
                  ) : (
                    "No se encontraron productos en el inventario. Da clic en \"Nuevo Producto\" para registrar uno."
                  )}
                </td>
              </tr>
            ) : (
              filteredData.map((item, i) => (
                <tr
                  key={item.id || i}
                  onClick={() => setPreviewProduct(item)}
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
                        <Package2 className="w-5 h-5 text-[#A96F3F]" />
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
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full bg-[#D9C2A3]/40 text-xs text-[#59321F] font-medium">
                      {item.cat}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span
                      className={`font-bold ${
                        item.stock === 0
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
                          setPreviewProduct(item);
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
                        title="Editar producto o ajustar stock"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setProductToDelete(item);
                          }}
                          className="p-1.5 text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 rounded-lg transition-all cursor-pointer"
                          title="Eliminar producto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
      </div>

      {/* Product Preview Modal */}
      {previewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setPreviewProduct(null)}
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
                  <h2 className="text-lg font-bold text-[#292522]">Vista Previa del Producto</h2>
                  <p className="text-xs text-[#59321F]/70">Ficha técnica y estado de existencias</p>
                </div>
              </div>
              <button
                onClick={() => setPreviewProduct(null)}
                className="p-2 text-[#59321F]/60 hover:text-[#292522] rounded-xl hover:bg-[#D9C2A3]/40 transition-colors"
                title="Cerrar vista previa"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Top Section: Photo and Details */}
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                {/* Large Photo */}
                <div className="w-full sm:w-52 sm:h-52 aspect-square rounded-2xl bg-white border border-[#D9C2A3] flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                  {previewProduct.image_url ? (
                    <img
                      src={previewProduct.image_url}
                      alt={previewProduct.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-[#A96F3F]/60 gap-2 p-4 text-center">
                      <Package2 className="w-14 h-14" />
                      <span className="text-xs text-[#59321F]/60">Sin fotografía registrada</span>
                    </div>
                  )}
                </div>

                {/* Main Information */}
                <div className="flex-1 space-y-3 w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#D9C2A3]/50 text-[#59321F] border border-[#D9C2A3] flex items-center gap-1.5">
                      <Tag className="w-3 h-3 text-[#A96F3F]" />
                      {previewProduct.cat}
                    </span>

                    {/* Status Badge */}
                    {previewProduct.status === "ok" && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3" />
                        Disponible
                      </span>
                    )}
                    {previewProduct.status === "warning" && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-3 h-3" />
                        Stock Bajo (&lt; {previewProduct.lowStockThreshold || 5})
                      </span>
                    )}
                    {previewProduct.status === "danger" && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-300 flex items-center gap-1.5">
                        <XCircle className="w-3 h-3" />
                        Agotado
                      </span>
                    )}
                  </div>

                  <h3 className="text-2xl font-bold tracking-tight text-[#292522]">{previewProduct.name}</h3>

                  <div className="flex items-center gap-2 text-xs text-[#59321F] bg-white px-3 py-2 rounded-xl border border-[#D9C2A3] w-fit">
                    <Hash className="w-3.5 h-3.5 text-[#A96F3F]" />
                    <span className="font-mono">SKU: {previewProduct.sku}</span>
                  </div>

                  {previewProduct.created_at && (
                    <div className="flex items-center gap-2 text-xs text-[#59321F]/70">
                      <Calendar className="w-3.5 h-3.5 text-[#A96F3F]" />
                      <span>
                        Registrado el{" "}
                        {new Date(previewProduct.created_at).toLocaleDateString("es-MX", {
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
                      className={`text-2xl font-extrabold ${
                        previewProduct.stock === 0
                          ? "text-red-600"
                          : previewProduct.stock < 5
                          ? "text-amber-600"
                          : "text-emerald-700"
                      }`}
                    >
                      {previewProduct.stock}
                    </span>
                    <span className="text-xs text-[#59321F]/60">unidades</span>
                  </div>
                  <p className="text-[11px] text-[#59321F]/60 mt-1">Listos para entrega inmediata</p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#D9C2A3]">
                  <span className="text-xs text-[#59321F]/70 block mb-1">En Préstamo Activo</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-[#A96F3F]">
                      {previewProduct.loaned}
                    </span>
                    <span className="text-xs text-[#59321F]/60">unidades</span>
                  </div>
                  <p className="text-[11px] text-[#59321F]/60 mt-1">En manos de colaboradores</p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#D9C2A3]">
                  <span className="text-xs text-[#59321F]/70 block mb-1">Inventario Total</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-[#292522]">
                      {previewProduct.stock + previewProduct.loaned}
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
                  <span className="font-mono text-[#292522]">{previewProduct.id || "N/A (Local)"}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#D9C2A3]/50">
                  <span className="text-[#59321F]/70">Umbral Mínimo Recomendado</span>
                  <span className="text-[#292522] font-medium">
                    {previewProduct.lowStockThreshold || 5} unidades
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#59321F]/70">Estado de Suministro</span>
                  <span className="text-[#292522] font-medium">
                    {previewProduct.stock === 0
                      ? "Sin inventario disponible para entrega"
                      : previewProduct.stock < 5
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
                  onClick={() => openEditModal(previewProduct)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#59321F] hover:text-[#F8F3EB] bg-[#D9C2A3]/40 hover:bg-[#A96F3F] border border-[#D9C2A3] rounded-xl transition-colors cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  Editar / Stock
                </button>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setProductToDelete(previewProduct)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-red-700 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Eliminar
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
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
        open={Boolean(productToDelete)}
        title="Eliminar Producto"
        itemLabel={productToDelete ? `${productToDelete.name} (SKU: ${productToDelete.sku})` : ""}
        description="¿Seguro que deseas eliminar este producto del inventario?"
        warning={
          productToDelete && productToDelete.loaned > 0
            ? `Este producto tiene ${productToDelete.loaned} unidad(es) prestadas. Al eliminarlo también se borrarán sus préstamos y consumos registrados.`
            : "También se eliminará su historial de préstamos y consumos asociados."
        }
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setProductToDelete(null)}
      />

      {/* Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm">
          <div className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-[#292522]">
            <div className="p-6 border-b border-[#D9C2A3] flex justify-between items-start bg-white/60">
              <div>
                <h2 className="text-xl font-bold text-[#292522]">
                  {editingProduct ? "Editar Producto / Ajustar Stock" : "Registrar Nuevo Producto"}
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
                  setEditingProduct(null);
                }}
                className="text-[#59321F]/60 hover:text-[#292522]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div className="p-6 space-y-4">
                <div>
                  <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                    Nombre del Producto *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 focus:border-[#A96F3F]"
                    placeholder="Ej. Cámara Canon EOS R5"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                      SKU (Código único) *
                    </label>
                    <input
                      type="text"
                      required
                      value={formSku}
                      onChange={(e) => setFormSku(e.target.value)}
                      className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 focus:border-[#A96F3F]"
                      placeholder="CAM-CAN-001"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                      {editingProduct ? "Stock en Almacén" : "Stock Inicial"}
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
                        Selecciona una categoría...
                      </option>
                      {categories.map((c) => (
                        <option key={c} value={c} className="bg-[#F8F3EB] text-[#292522]">
                          {c}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setIsCategoryModalOpen(true)}
                      className="px-3 py-2 bg-[#D9C2A3]/40 text-[#59321F] hover:bg-[#A96F3F] hover:text-[#F8F3EB] border border-[#D9C2A3] rounded-lg transition-colors flex items-center gap-1 text-sm font-medium cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Nueva
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                    Fotografía del Producto
                  </label>
                  <div className="flex items-center gap-4">
                    <div className="relative shrink-0 w-24 h-24 rounded-xl border-2 border-dashed border-[#D9C2A3] bg-white flex items-center justify-center overflow-hidden">
                      {productImage ? (
                        <img
                          src={productImage}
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
                    setEditingProduct(null);
                    setProductImage(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-[#59321F] hover:text-[#292522] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSavingProduct && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {isSavingProduct
                      ? "Guardando..."
                      : editingProduct
                      ? "Guardar Cambios"
                      : "Guardar Producto"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm">
          <div className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden text-[#292522]">
            <div className="p-6 border-b border-[#D9C2A3] flex justify-between items-center bg-white/60">
              <h2 className="text-lg font-bold">Crear Categoría</h2>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-[#59321F]/60 hover:text-[#292522]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory}>
              <div className="p-6">
                <label className="text-sm font-medium text-[#59321F] mb-1.5 block">
                  Nombre de la Categoría
                </label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 focus:border-[#A96F3F]"
                  placeholder="Ej. Drones"
                />
              </div>
              <div className="p-6 border-t border-[#D9C2A3] bg-white/50 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#59321F] hover:text-[#292522] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingCategory}
                  className="px-4 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {isSavingCategory && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Crear</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Camera Viewfinder Modal */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
          <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/50">
              <h2 className="text-lg font-bold">Capturar Fotografía</h2>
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
                className="flex items-center gap-2 px-8 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-full text-sm font-bold transition-all shadow-[0_0_20px_rgba(59,130,246,0.4)] hover:scale-105"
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
