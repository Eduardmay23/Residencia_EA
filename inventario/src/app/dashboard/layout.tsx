"use client";

import { useEffect, useState } from "react";
import { Package2, Wrench, Users, LayoutDashboard, LogOut, ClipboardList, BarChart3, Loader2, Menu, X, Moon, Sun } from "lucide-react";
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
  const { user, isAdmin, canAccess, signOut, loading } = useAuth();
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

  const routeTitles: Record<string, string> = {
    "/dashboard": "Panel Principal",
    "/dashboard/productos": "Catálogo de Productos",
    "/dashboard/herramientas": "Catálogo de Herramientas",
    "/dashboard/prestamos": "Préstamos y Salidas",
    "/dashboard/reportes": "Reportes y Auditoría",
    "/dashboard/usuarios": "Usuarios y Permisos",
  };
  const currentSectionTitle = routeTitles[pathname] || "Inventario";
  const formattedToday = new Date().toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className={`dashboard-shell min-h-screen md:h-screen md:overflow-hidden bg-[#F8F3EB] text-[#292522] flex flex-col md:flex-row font-sans overflow-x-hidden relative ${darkMode ? "dark-theme" : ""}`}>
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
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-[#292522] border-r border-[#59321F]/40 text-[#F8F3EB] flex flex-col shrink-0 transform transition-transform duration-200 ease-out md:static md:h-screen md:translate-x-0 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <div className="h-14 px-5 border-b border-[#59321F]/35 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[#59321F] border border-[#A96F3F]/40 rounded-md flex items-center justify-center">
              <Package2 className="w-4 h-4 text-[#F8F3EB]" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#F8F3EB] block leading-none">Inventario</span>
              <span className="text-[9px] text-[#D9C2A3]/65 font-mono tracking-widest uppercase">DECD System</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 rounded-md text-[#D9C2A3] hover:text-[#F8F3EB] hover:bg-[#59321F]/50"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D9C2A3]/45">
            Módulos
          </p>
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
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors border-l-2 ${isActive
                    ? "border-[#A96F3F] bg-[#59321F]/55 text-[#F8F3EB] font-semibold"
                    : "border-transparent text-[#D9C2A3]/80 hover:text-[#F8F3EB] hover:bg-[#59321F]/30 font-medium"
                    }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#D9C2A3]" : "text-[#D9C2A3]/70"}`} />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
        </nav>

        {/* Footer (Theme Toggle & Logout) */}
        <div className="p-3 mt-auto border-t border-[#59321F]/35 space-y-0.5">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="w-full flex items-center gap-3 px-3 py-2 text-[#D9C2A3]/85 hover:text-[#F8F3EB] hover:bg-[#59321F]/35 rounded-md transition-colors text-sm font-medium cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
            <span>{darkMode ? "Modo Claro" : "Modo Oscuro"}</span>
          </button>
          <button
            onClick={() => signOut()}
            className="w-full flex items-center gap-3 px-3 py-2 text-[#D9C2A3]/85 hover:text-red-300 hover:bg-red-500/15 rounded-md transition-colors text-sm font-medium cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Main Content wrapper */}
      <div className="flex-1 relative z-10 flex flex-col min-h-[calc(100vh-57px)] md:h-screen overflow-y-auto md:overflow-hidden">
        <div className="hidden md:flex h-14 px-6 border-b border-[#D9C2A3] bg-white items-center justify-between shrink-0">
          <span className="text-sm font-semibold text-[#292522] tracking-tight">
            {currentSectionTitle}
          </span>
          <span className="text-xs text-[#59321F]/70 capitalize">
            {formattedToday}
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
