"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Package2, Lock, Mail, User, ShieldCheck, AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const [isFirstAdmin, setIsFirstAdmin] = useState(false);
  const [checkingInitialState, setCheckingInitialState] = useState(true);

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function checkUsers() {
      try {
        const { data, error } = await supabase.from("user_profiles").select("id").limit(1);
        if (!error && data && data.length === 0) {
          setIsFirstAdmin(true);
        }
      } catch (err) {
        console.error("Error checking initial users:", err);
      } finally {
        setCheckingInitialState(false);
      }
    }

    checkUsers();
  }, [supabase]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      if (isFirstAdmin) {
        // Registro del primer Super Administrador
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password,
          options: {
            data: {
              full_name: fullName.trim() || "Administrador Principal",
              role: "admin",
              can_access_inventory: true,
              can_access_loans: true,
              can_access_reports: true,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          router.push("/dashboard");
          return;
        } else {
          setSuccessMessage(
            "¡Cuenta de Administrador creada! Si tienes confirmación de correo activa en Supabase, revisa tu bandeja. Si no, ya puedes iniciar sesión."
          );
          setIsFirstAdmin(false);
        }
      } else {
        // Inicio de sesión normal
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });

        if (error) {
          if (error.message.toLowerCase().includes("invalid login credentials")) {
            throw new Error("Correo o contraseña incorrectos.");
          }
          throw error;
        }

        // Validar si la cuenta está activa
        if (data.user) {
          const { data: profile } = await supabase
            .from("user_profiles")
            .select("is_active, role")
            .eq("id", data.user.id)
            .single();

          if (profile && profile.is_active === false) {
            await supabase.auth.signOut();
            throw new Error("Tu cuenta ha sido desactivada por el administrador del sistema.");
          }
        }

        router.push("/dashboard");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al procesar la solicitud.";
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full bg-[#F8F3EB]/80 border border-[#D9C2A3] text-[#292522] rounded-lg py-2.5 pl-10 pr-3 text-sm placeholder:text-[#292522]/55 focus:outline-none focus:ring-2 focus:ring-[#A96F3F]/40 focus:border-[#A96F3F] focus:bg-[#F8F3EB]/95 transition-all";

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden font-sans">
      {/* Imagen de fondo panorámica 16:9 a pantalla completa */}
      <Image
        src="/login-bg-wide.jpg"
        alt="Arco maya de Escárcega"
        fill
        preload
        sizes="100vw"
        className="object-cover object-center -z-20"
      />
      {/* Capa ligera para dar contraste a la tarjeta */}
      <div className="absolute inset-0 bg-[#292522]/10 -z-10" />

      {/* Tarjeta de inicio de sesión */}
      <div className="w-full max-w-[320px] bg-[#F8F3EB]/45 backdrop-blur-[3px] border border-[#F8F3EB]/60 rounded-xl shadow-xl px-6 py-6">
        {/* Logo y encabezado */}
        <div className="flex flex-col items-center mb-5">
          <div className="w-12 h-12 bg-[#59321F] border border-[#A96F3F]/40 rounded-xl flex items-center justify-center mb-2.5 shadow-md">
            <Package2 className="text-[#F8F3EB] w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold text-[#292522] tracking-tight">DECD Inventario</h1>
          <p className="text-black text-xs mt-0.5 text-center font-semibold">
            {isFirstAdmin
              ? "Configura la cuenta del Super Administrador"
              : "Sistema de control de inventario"}
          </p>
        </div>

        {/* Banner de Primer Administrador */}
        {isFirstAdmin && !checkingInitialState && (
          <div className="mb-4 p-3 rounded-lg bg-[#D9C2A3]/40 border border-[#A96F3F]/40 text-[#59321F] text-xs flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#A96F3F]" />
            <p>
              <strong>Creando Super Administrador.</strong> Será la cuenta principal con control total para crear
              usuarios y asignar permisos.
            </p>
          </div>
        )}

        {/* Mensajes de error o éxito */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 rounded-lg bg-[#D9C2A3]/40 border border-[#A96F3F]/40 text-[#59321F] text-xs flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#A96F3F]" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleAuth} className="space-y-3">
          {isFirstAdmin && (
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A96F3F] pointer-events-none" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nombre completo"
                className={inputClass}
              />
            </div>
          )}

          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A96F3F] pointer-events-none" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Correo electrónico"
              className={inputClass}
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A96F3F] pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              autoComplete={isFirstAdmin ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña"
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#A96F3F] hover:text-[#59321F] transition-colors"
              title={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || checkingInitialState}
            className="w-full mt-2 flex items-center justify-center gap-2 bg-[#59321F] hover:bg-[#A96F3F] text-[#F8F3EB] text-sm font-bold uppercase tracking-wide rounded-lg py-3 shadow-md transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <span>{isFirstAdmin ? "Crear Super Administrador" : "Iniciar Sesión"}</span>
            )}
          </button>
        </form>

        {!isFirstAdmin && (
          <p className="text-center text-[11px] text-[#292522] font-medium mt-4">
            ¿Olvidaste tu contraseña? Contacta al administrador del sistema.
          </p>
        )}
      </div>
    </div>
  );
}
