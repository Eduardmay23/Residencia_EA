"use client";

import { useEffect } from "react";
import { Package2, Users, LayoutDashboard, LogOut, ClipboardList, BarChart3, ShieldCheck, User, Loader2 } from "lucide-react";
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
    <div className="min-h-screen bg-[#F8F3EB] text-[#292522] flex font-sans overflow-hidden relative">
      {/* Subtle Warm Background Accents */}
      <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-[#D9C2A3]/25 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[50%] h-[50%] bg-[#A96F3F]/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Sidebar */}
      <aside className="w-64 bg-[#292522] border-r border-[#59321F]/40 text-[#F8F3EB] flex flex-col relative z-20 shrink-0">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-[#59321F] border border-[#A96F3F]/40 rounded-xl flex items-center justify-center shadow-md">
            <Package2 className="w-6 h-6 text-[#F8F3EB]" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-[#F8F3EB] block leading-tight">Inventario</span>
            <span className="text-[10px] text-[#D9C2A3]/70 font-mono tracking-wider uppercase">DECD System</span>
          </div>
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

        {/* Footer (Logout) */}
        <div className="p-4 mt-auto border-t border-[#59321F]/40">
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
      <div className="flex-1 relative z-10 flex flex-col h-screen overflow-hidden">
        {children}
      </div>
    </div>
  );
}
