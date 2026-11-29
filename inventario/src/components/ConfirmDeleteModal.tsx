"use client";

import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  itemLabel: string;
  description?: string;
  warning?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDeleteModal({
  open,
  title,
  itemLabel,
  description,
  warning,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm"
      onClick={() => !loading && onCancel()}
    >
      <div
        className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden text-[#292522]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-[#D9C2A3] flex justify-between items-start bg-white/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#292522]">{title}</h2>
              <p className="text-xs text-[#59321F]/70">Esta acción no se puede deshacer</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            disabled={loading}
            className="p-1.5 text-[#59321F]/60 hover:text-[#292522] rounded-lg hover:bg-[#D9C2A3]/40 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-[#292522]">
            {description || "¿Seguro que deseas eliminar el siguiente registro?"}
          </p>
          <div className="px-4 py-3 rounded-xl bg-white border border-[#D9C2A3] text-sm font-semibold text-[#292522] break-words">
            {itemLabel}
          </div>
          {warning && (
            <div className="flex gap-2.5 p-3 rounded-xl bg-[#D9C2A3]/30 border border-[#A96F3F]/40 text-xs text-[#59321F]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#A96F3F]" />
              <span>{warning}</span>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#D9C2A3] bg-white/50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-[#59321F] hover:text-[#292522] transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            <span>{loading ? "Eliminando..." : "Sí, eliminar"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
