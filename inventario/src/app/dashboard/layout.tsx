"use client";

import { useEffect, useState } from "react";
import { Package2, Wrench, Users, LayoutDashboard, LogOut, ClipboardList, BarChart3, ShieldCheck, User, Loader2, Menu, X, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, user, isAdmin, canAccess, signOut, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem("decd-theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark-theme", darkMode);
    return () => {
      document.documentElement.classList.remove("dark-theme");
    };
  }, [darkMode]);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("decd-theme", next ? "dark" : "light");
      } catch {
        // Ignorar errores de almacenamiento local
      }
      return next;
    });
  };

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#F8F3EB] text-[#292522] flex items-center justify-center">
        <div className="flex items-center gap-3 text-[#59321F] text-sm font-medium">
          <Loader2 className="w-5 h-5 animate-spin text-[#A96F3F]" />
          <span>Verificando sesión...</span>
        </div>
      </div>
    );
  }

  // Comprobar visibilidad de cada apartado
  const showInventory = isAdmin || canAccess("inventory");
  const showLoans = isAdmin || canAccess("loans");
  const showReports = isAdmin || canAccess("reports");
  const showUsers = isAdmin;

  const navItems = [
    {
      href: "/dashboard",
      label: "Panel Principal",
      icon: LayoutDashboard,
      show: true,
    },
    {
      href: "/dashboard/productos",
      label: "Productos",
      icon: Package2,
      show: showInventory,
    },
    {
      href: "/dashboard/herramientas",
      label: "Herramientas",
      icon: Wrench,
      show: showInventory,
    },
    {
      href: "/dashboard/prestamos",
      label: "Préstamos y Salidas",
      icon: ClipboardList,
      show: showLoans,
    },
    {
      href: "/dashboard/reportes",
      label: "Reportes y Auditoría",
      icon: BarChart3,
      show: showReports,
    },
    {
      href: "/dashboard/usuarios",
      label: "Usuarios y Permisos",
      icon: Users,
      show: showUsers,
    },
  ];

  return (
    <div className={`dashboard-shell min-h-screen md:h-screen md:overflow-hidden bg-[#F8F3EB] text-[#292522] flex flex-col md:flex-row font-sans overflow-x-hidden relative ${darkMode ? "dark-theme" : ""}`}>
      {/* Subtle Warm Background Accents */}
      <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-[#D9C2A3]/25 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[50%] h-[50%] bg-[#A96F3F]/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Mobile Top Bar */}
      <header className="md:hidden bg-[#292522] text-[#F8F3EB] border-b border-[#59321F]/40 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#59321F] border border-[#A96F3F]/40 rounded-lg flex items-center justify-center">
            <Package2 className="w-4 h-4 text-[#F8F3EB]" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight block leading-tight">Inventario</span>
            <span className="text-[9px] text-[#D9C2A3]/70 font-mono tracking-wider uppercase">DECD System</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-2 rounded-lg text-[#D9C2A3] hover:text-[#F8F3EB] hover:bg-[#59321F]/50 transition-colors cursor-pointer"
            aria-label={darkMode ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            title={darkMode ? "Modo Claro" : "Modo Oscuro"}
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-lg text-[#D9C2A3] hover:text-[#F8F3EB] hover:bg-[#59321F]/50 transition-colors"
            aria-label="Abrir menú"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-[#292522]/60 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar (Drawer en móvil, fijo en escritorio) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#292522] border-r border-[#59321F]/40 text-[#F8F3EB] flex flex-col shrink-0 transform transition-transform duration-200 ease-out md:static md:h-screen md:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#59321F] border border-[#A96F3F]/40 rounded-xl flex items-center justify-center shadow-md">
              <Package2 className="w-6 h-6 text-[#F8F3EB]" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-[#F8F3EB] block leading-tight">Inventario</span>
              <span className="text-[10px] text-[#D9C2A3]/70 font-mono tracking-wider uppercase">DECD System</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-[#D9C2A3] hover:text-[#F8F3EB] hover:bg-[#59321F]/50"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="px-4 mb-2">
          <div className="p-3 rounded-2xl bg-[#59321F]/40 border border-[#A96F3F]/30 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#292522] border border-[#A96F3F]/40 flex items-center justify-center text-[#F8F3EB]">
              {isAdmin ? <ShieldCheck className="w-5 h-5 text-[#D9C2A3]" /> : <User className="w-5 h-5 text-[#A96F3F]" />}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-[#F8F3EB] truncate">
                {profile?.full_name || user?.email?.split("@")[0] || (loading ? "Cargando..." : "Invitado")}
              </p>
              <p className="text-[11px] text-[#D9C2A3] flex items-center gap-1 font-medium">
                {isAdmin ? (
                  <span className="text-[#D9C2A3]">Super Admin</span>
                ) : (
                  <span>Usuario Estándar</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 space-y-1 mt-3 overflow-y-auto">
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-[#A96F3F] text-[#F8F3EB] font-semibold shadow-md"
                      : "text-[#D9C2A3] hover:text-[#F8F3EB] hover:bg-[#59321F]/50"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "text-[#F8F3EB]" : "text-[#D9C2A3]"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
        </nav>

        {/* Footer (Theme Toggle & Logout) */}
        <div className="p-4 mt-auto border-t border-[#59321F]/40 space-y-1">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-[#D9C2A3] hover:text-[#F8F3EB] hover:bg-[#59321F]/50 rounded-xl transition-all text-sm font-medium cursor-pointer"
          >
            {darkMode ? <Sun className="w-5 h-5 text-amber-300" /> : <Moon className="w-5 h-5" />}
            <span>{darkMode ? "Modo Claro" : "Modo Oscuro"}</span>
          </button>
          <button
            onClick={() => signOut()}
            className="w-full flex items-center gap-3 px-4 py-3 text-[#D9C2A3] hover:text-red-300 hover:bg-red-500/15 rounded-xl transition-all text-sm font-medium cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Main Content wrapper */}
      <div className="flex-1 relative z-10 flex flex-col min-h-[calc(100vh-57px)] md:h-screen overflow-y-auto md:overflow-hidden">
        {children}
      </div>
    </div>
  );
}
