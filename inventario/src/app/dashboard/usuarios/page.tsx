"use client";

import { useState, useEffect } from "react";
import {
  UserPlus,
  Shield,
  ShieldAlert,
  X,
  Package2,
  ClipboardList,
  BarChart3,
  Loader2,
  Lock,
  Mail,
  User,
  Sliders,
  CheckCircle2,
  XCircle,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { getAllUsers, createUserByAdmin, updateUserPermissions } from "@/lib/services/users";
import { UserProfile, Role } from "@/types";

export default function UsuariosPage() {
  const { profile, isAdmin, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Modales
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  // Estados Formulario Crear Usuario
  const [newFullName, setNewFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<Role>("editor");
  const [newCanInventory, setNewCanInventory] = useState(true);
  const [newCanLoans, setNewCanLoans] = useState(true);
  const [newCanReports, setNewCanReports] = useState(false);
  const [newCanDelete, setNewCanDelete] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Estados Formulario Editar Permisos
  const [editRole, setEditRole] = useState<Role>("editor");
  const [editCanInventory, setEditCanInventory] = useState(true);
  const [editCanLoans, setEditCanLoans] = useState(true);
  const [editCanReports, setEditCanReports] = useState(false);
  const [editCanDelete, setEditCanDelete] = useState(false);
  const [editIsActive, setEditIsActive] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    async function fetchUsers() {
      setLoading(true);
      const data = await getAllUsers();
      setUsers(data);
      setLoading(false);
    }

    if (isAdmin) {
      fetchUsers();
    }
  }, [isAdmin]);

  const handleOpenEdit = (user: UserProfile) => {
    setEditingUser(user);
    setEditRole(user.role);
    setEditCanInventory(Boolean(user.can_access_inventory));
    setEditCanLoans(Boolean(user.can_access_loans));
    setEditCanReports(Boolean(user.can_access_reports));
    setEditCanDelete(Boolean(user.can_delete));
    setEditIsActive(user.is_active !== false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setIsUpdating(true);
    try {
      const updated = await updateUserPermissions(editingUser.id, {
        role: editRole,
        can_access_inventory: editCanInventory,
        can_access_loans: editCanLoans,
        can_access_reports: editCanReports,
        can_delete: editCanDelete,
        is_active: editIsActive,
      });

      if (updated) {
        setUsers((prev) =>
          prev.map((u) => (u.id === editingUser.id ? { ...u, ...updated } : u))
        );
      }
      setEditingUser(null);
    } catch (err: unknown) {
      alert("Error al actualizar permisos: " + (err instanceof Error ? err.message : "Error"));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSaving(true);

    try {
      await createUserByAdmin({
        email: newEmail,
        password: newPassword,
        fullName: newFullName,
        role: newRole,
        canAccessInventory: newCanInventory,
        canAccessLoans: newCanLoans,
        canAccessReports: newCanReports,
        canDelete: newCanDelete,
      });

      // Recargar lista de usuarios
      const updatedList = await getAllUsers();
      setUsers(updatedList);

      // Limpiar y cerrar
      setNewFullName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("editor");
      setNewCanInventory(true);
      setNewCanLoans(true);
      setNewCanReports(false);
      setNewCanDelete(false);
      setIsCreateModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al crear usuario";
      setFormError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Pantalla de bloqueo si no es Administrador
  if (!authLoading && !isAdmin) {
    return (
      <main className="flex-1 p-8 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-[#D9C2A3] rounded-3xl p-8 text-center shadow-lg">
          <div className="w-16 h-16 bg-red-50 border border-red-200 rounded-2xl flex items-center justify-center mx-auto mb-4 text-red-600">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2 text-[#292522]">Acceso Restringido</h2>
          <p className="text-[#59321F]/80 text-sm mb-6">
            Solo el Administrador del sistema tiene autorización para ver y configurar los permisos de otros usuarios.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-6 py-2.5 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] font-semibold rounded-xl text-sm transition-colors"
          >
            Volver al Panel Principal
          </Link>
        </div>
      </main>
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
            <span className="text-[#292522] font-medium">Control de Acceso</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#292522]">Gestión de Usuarios</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#D9C2A3]/50 text-[#59321F] border border-[#A96F3F]/40">
              <Shield className="w-3 h-3" /> Panel del Administrador
            </span>
          </div>
          <p className="text-[#59321F]/80 mt-1">
            Crea usuarios y define a qué apartados del inventario tiene permiso acceder cada uno.
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] rounded-xl text-sm font-semibold transition-all shadow-md cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Nuevo Usuario
        </button>
      </header>

      {/* Tabla de Usuarios */}
      <div className="bg-white/95 border border-[#D9C2A3] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[680px]">
          <thead className="bg-[#D9C2A3]/30 border-b border-[#D9C2A3] text-[#59321F] font-semibold">
            <tr>
              <th className="px-6 py-4">Usuario</th>
              <th className="px-6 py-4">Rol</th>
              <th className="px-6 py-4">Estado</th>
              <th className="px-6 py-4">Módulos Permitidos</th>
              <th className="px-6 py-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D9C2A3]/50">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-[#59321F]">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-[#A96F3F]" />
                    <span>Cargando usuarios...</span>
                  </div>
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-[#59321F]/70">
                  No hay usuarios registrados aparte del administrador.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="hover:bg-[#F8F3EB] transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#59321F] border border-[#A96F3F]/40 flex items-center justify-center text-[#F8F3EB] font-bold text-sm">
                        {u.full_name?.charAt(0).toUpperCase() || "U"}
                      </div>
                      <div>
                        <div className="font-semibold text-[#292522] flex items-center gap-2">
                          {u.full_name}
                          {u.id === profile?.id && (
                            <span className="text-[10px] bg-[#A96F3F]/20 text-[#59321F] border border-[#A96F3F]/40 px-1.5 py-0.5 rounded font-mono">
                              TÚ
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#59321F]/70">{u.email || "Sin correo"}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        u.role === "admin"
                          ? "bg-[#59321F] text-[#F8F3EB] border-[#59321F]"
                          : "bg-[#D9C2A3]/40 text-[#59321F] border-[#D9C2A3]"
                      }`}
                    >
                      {u.role === "admin" ? "Administrador" : "Usuario Estándar"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {u.is_active !== false ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Activo
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs text-rose-700 font-medium">
                        <XCircle className="w-3.5 h-3.5" /> Desactivado
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {u.role === "admin" ? (
                      <span className="text-xs text-[#59321F] font-semibold">
                        Acceso Total (Todos los apartados)
                      </span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {u.can_access_inventory && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F8F3EB] border border-[#D9C2A3] text-xs text-[#292522]">
                            <Package2 className="w-3 h-3 text-[#59321F]" /> Productos
                          </span>
                        )}
                        {u.can_access_loans && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F8F3EB] border border-[#D9C2A3] text-xs text-[#292522]">
                            <ClipboardList className="w-3 h-3 text-[#A96F3F]" /> Préstamos
                          </span>
                        )}
                        {u.can_access_reports && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F8F3EB] border border-[#D9C2A3] text-xs text-[#292522]">
                            <BarChart3 className="w-3 h-3 text-emerald-700" /> Reportes
                          </span>
                        )}
                        {u.can_delete && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 border border-red-200 text-xs text-red-700">
                            <Trash2 className="w-3 h-3 text-red-600" /> Puede eliminar
                          </span>
                        )}
                        {!u.can_access_inventory && !u.can_access_loans && !u.can_access_reports && (
                          <span className="text-xs text-[#59321F]/60 italic">Sin apartados permitidos</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {u.id !== profile?.id && (
                      <button
                        onClick={() => handleOpenEdit(u)}
                        className="text-[#59321F] hover:text-[#F8F3EB] font-medium text-xs border border-[#D9C2A3] bg-[#F8F3EB] hover:bg-[#59321F] px-3 py-1.5 rounded-lg transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sliders className="w-3 h-3" /> Configurar Permisos
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Crear Nuevo Usuario */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm">
          <div className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-[#292522]">
            <div className="p-6 border-b border-[#D9C2A3] flex justify-between items-center bg-white/60">
              <div>
                <h2 className="text-xl font-bold text-[#292522]">Registrar Nuevo Usuario</h2>
                <p className="text-xs text-[#59321F]/70 mt-0.5">
                  Crea credenciales y asigna a qué secciones podrá ingresar.
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-[#59321F]/60 hover:text-[#292522]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser}>
              <div className="p-6 space-y-4 max-h-[72vh] overflow-y-auto">
                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#59321F] mb-1.5 block">
                    Nombre Completo
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A96F3F]" />
                    <input
                      type="text"
                      required
                      value={newFullName}
                      onChange={(e) => setNewFullName(e.target.value)}
                      placeholder="Ej. Juan Pérez"
                      className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-xl py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#59321F] mb-1.5 block">
                      Correo Electrónico
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A96F3F]" />
                      <input
                        type="email"
                        required
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="usuario@empresa.com"
                        className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-xl py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#59321F] mb-1.5 block">
                      Contraseña Temporal
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A96F3F]" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="w-full bg-white border border-[#D9C2A3] text-[#292522] rounded-xl py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#59321F] mb-1.5 block">
                    Rol del Usuario
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as Role)}
                    className="w-full bg-white border border-[#D9C2A3] rounded-xl py-2 px-3 text-sm text-[#292522] focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40"
                  >
                    <option value="editor" className="bg-[#F8F3EB]">
                      Usuario Estándar (Acceso según permisos asignados)
                    </option>
                    <option value="admin" className="bg-[#F8F3EB]">
                      Administrador (Acceso total al sistema)
                    </option>
                  </select>
                </div>

                {/* Apartados Permitidos (Checkboxes) */}
                {newRole !== "admin" && (
                  <div className="pt-2 border-t border-[#D9C2A3]">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#59321F] mb-3 block">
                      Decidir qué apartados puede ver este usuario:
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#D9C2A3] hover:border-[#A96F3F] cursor-pointer transition-all">
                        <div className="flex items-center gap-3">
                          <Package2 className="w-4 h-4 text-[#59321F]" />
                          <div>
                            <p className="text-sm font-medium text-[#292522]">Inventario (Productos)</p>
                            <p className="text-xs text-[#59321F]/70">Ver catálogo y gestionar existencias</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={newCanInventory}
                          onChange={(e) => setNewCanInventory(e.target.checked)}
                          className="w-5 h-5 rounded accent-[#59321F]"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#D9C2A3] hover:border-[#A96F3F] cursor-pointer transition-all">
                        <div className="flex items-center gap-3">
                          <ClipboardList className="w-4 h-4 text-[#A96F3F]" />
                          <div>
                            <p className="text-sm font-medium text-[#292522]">Préstamos y Consumo</p>
                            <p className="text-xs text-[#59321F]/70">Registrar salidas de equipos y suministros</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={newCanLoans}
                          onChange={(e) => setNewCanLoans(e.target.checked)}
                          className="w-5 h-5 rounded accent-[#59321F]"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#D9C2A3] hover:border-[#A96F3F] cursor-pointer transition-all">
                        <div className="flex items-center gap-3">
                          <BarChart3 className="w-4 h-4 text-emerald-700" />
                          <div>
                            <p className="text-sm font-medium text-[#292522]">Reportes y Auditoría</p>
                            <p className="text-xs text-[#59321F]/70">Consultar estadísticas y trazabilidad</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={newCanReports}
                          onChange={(e) => setNewCanReports(e.target.checked)}
                          className="w-5 h-5 rounded accent-[#59321F]"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 rounded-xl bg-red-50 border border-red-200 hover:border-red-300 cursor-pointer transition-all">
                        <div className="flex items-center gap-3">
                          <Trash2 className="w-4 h-4 text-red-600" />
                          <div>
                            <p className="text-sm font-medium text-[#292522]">Permiso para Eliminar</p>
                            <p className="text-xs text-red-700/80">Borrar productos, herramientas, categorías, préstamos y movimientos</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={newCanDelete}
                          onChange={(e) => setNewCanDelete(e.target.checked)}
                          className="w-5 h-5 rounded accent-red-600"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-[#D9C2A3] bg-white/50 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#59321F] hover:text-[#292522] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] font-semibold rounded-xl text-sm transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isSaving ? "Creando..." : "Crear Usuario"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Modificar Permisos de Usuario Existente */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292522]/60 backdrop-blur-sm">
          <div className="bg-[#F8F3EB] border border-[#D9C2A3] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-[#292522]">
            <div className="p-6 border-b border-[#D9C2A3] flex justify-between items-center bg-white/60">
              <div>
                <h2 className="text-xl font-bold text-[#292522]">Modificar Permisos</h2>
                <p className="text-xs text-[#59321F]/70 mt-0.5">
                  Usuario: <span className="text-[#292522] font-semibold">{editingUser.full_name}</span> ({editingUser.email})
                </p>
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="text-[#59321F]/60 hover:text-[#292522]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit}>
              <div className="p-6 space-y-4 max-h-[72vh] overflow-y-auto">
                {/* Switch Estado Activo / Inactivo */}
                <div className="p-4 rounded-xl bg-white border border-[#D9C2A3] flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#292522]">Estado de la Cuenta</p>
                    <p className="text-xs text-[#59321F]/70">Si se desactiva, el usuario no podrá iniciar sesión.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditIsActive(!editIsActive)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      editIsActive
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-rose-100 text-rose-800 border border-rose-300"
                    }`}
                  >
                    {editIsActive ? "Cuenta Activa" : "Cuenta Desactivada"}
                  </button>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#59321F] mb-1.5 block">
                    Rol
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as Role)}
                    className="w-full bg-white border border-[#D9C2A3] rounded-xl py-2 px-3 text-sm text-[#292522] focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40"
                  >
                    <option value="editor" className="bg-[#F8F3EB]">
                      Usuario Estándar
                    </option>
                    <option value="admin" className="bg-[#F8F3EB]">
                      Administrador (Acceso Total)
                    </option>
                  </select>
                </div>

                {editRole !== "admin" && (
                  <div className="pt-2 border-t border-[#D9C2A3]">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#59321F] mb-3 block">
                      Apartados Permitidos:
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#D9C2A3] hover:border-[#A96F3F] cursor-pointer">
                        <div className="flex items-center gap-3">
                          <Package2 className="w-4 h-4 text-[#59321F]" />
                          <span className="text-sm font-medium text-[#292522]">Inventario (Productos)</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={editCanInventory}
                          onChange={(e) => setEditCanInventory(e.target.checked)}
                          className="w-5 h-5 rounded accent-[#59321F]"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#D9C2A3] hover:border-[#A96F3F] cursor-pointer">
                        <div className="flex items-center gap-3">
                          <ClipboardList className="w-4 h-4 text-[#A96F3F]" />
                          <span className="text-sm font-medium text-[#292522]">Préstamos y Consumo</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={editCanLoans}
                          onChange={(e) => setEditCanLoans(e.target.checked)}
                          className="w-5 h-5 rounded accent-[#59321F]"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#D9C2A3] hover:border-[#A96F3F] cursor-pointer">
                        <div className="flex items-center gap-3">
                          <BarChart3 className="w-4 h-4 text-emerald-700" />
                          <span className="text-sm font-medium text-[#292522]">Reportes y Auditoría</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={editCanReports}
                          onChange={(e) => setEditCanReports(e.target.checked)}
                          className="w-5 h-5 rounded accent-[#59321F]"
                        />
                      </label>
                    </div>

                    <label className="text-xs font-semibold uppercase tracking-wider text-[#59321F] mt-5 mb-3 block">
                      Acciones Especiales:
                    </label>
                    <label className="flex items-center justify-between p-3 rounded-xl bg-red-50 border border-red-200 hover:border-red-300 cursor-pointer">
                      <div className="flex items-center gap-3">
                        <Trash2 className="w-4 h-4 text-red-600" />
                        <div>
                          <p className="text-sm font-medium text-[#292522]">Permiso para Eliminar</p>
                          <p className="text-xs text-red-700/80">Borrar productos, préstamos, consumos y movimientos</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={editCanDelete}
                        onChange={(e) => setEditCanDelete(e.target.checked)}
                        className="w-5 h-5 rounded accent-red-600"
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-[#D9C2A3] bg-white/50 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-sm font-medium text-[#59321F] hover:text-[#292522] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-5 py-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] font-semibold rounded-xl text-sm transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {isUpdating && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Guardar Cambios</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
