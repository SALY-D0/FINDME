"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { Eye, EyeOff, LoaderCircle, Mail, MapPin, Store } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { ensureUserProfile, fetchUserProfile, getRoleFromProfile, persistAccountRole } from "@/lib/auth";
import { Toast } from "@/components/toast";

export default function LoginPage() {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" }>({ message: "", type: "info" });

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email || !password) {
      setToast({ message: "Llena todos los campos.", type: "error" });
      return;
    }

    setLoading(true);
    setToast({ message: "Validando credenciales...", type: "info" });

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error || !data.user) {
      setLoading(false);
      setToast({
        message: error?.message?.includes("Email not confirmed")
          ? "Cuenta no confirmada. Revisa tu correo o solicita reenvio."
          : "Credenciales incorrectas. Verifica email y contrasena.",
        type: "error"
      });
      return;
    }

    const profile = (await fetchUserProfile(supabase, data.user.id)) || (await ensureUserProfile(supabase, data.user));
    const role = getRoleFromProfile(profile, data.user);
    persistAccountRole(role);
    setToast({ message: "Bienvenido de vuelta.", type: "success" });

    router.push(role === "seller" ? "/vendedor/dashboard" : "/");
    router.refresh();
  }

  async function resendConfirmation() {
    if (!email) {
      setToast({ message: "Ingresa tu correo primero.", type: "error" });
      return;
    }

    const { error } = await supabase.auth.resend({ type: "signup", email });
    setToast({
      message: error ? `Error: ${error.message}` : "Correo de confirmacion reenviado. Revisa tu bandeja.",
      type: error ? "error" : "success"
    });
  }

  return (
    <main className="auth-page">
      <section className="auth-shell">
        <div className="auth-panel">
          <div className="auth-logo"><MapPin size={22} /> FindMe!</div>
          <h1>Bienvenido de vuelta</h1>
          <p>Accede a tu cuenta para seguir comprando, vendiendo y encontrando negocios cerca de ti.</p>
          <div className="auth-highlights">
            <span><Store size={16} /> Marketplace local</span>
            <span><Mail size={16} /> Chat comprador-vendedor</span>
          </div>
        </div>

        <form className="auth-card" onSubmit={handleLogin}>
          <h2>Iniciar sesion</h2>
          <p>Ingresa tus datos para continuar</p>

          <label className="auth-field">
            Correo electronico
            <input autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="tu@ejemplo.com" type="email" required />
          </label>

          <label className="auth-field">
            Contrasena
            <span className="password-row">
              <input autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} type={showPassword ? "text" : "password"} required />
              <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label="Mostrar u ocultar contrasena">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>

          <button className="auth-link-button" type="button" onClick={resendConfirmation}>
            No recibi confirmacion, reenviar
          </button>

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? <LoaderCircle className="spin" size={18} /> : null}
            {loading ? "Validando..." : "Ingresar"}
          </button>

          <Toast message={toast.message} type={toast.type} />

          <div className="auth-footer">
            No tienes cuenta? <Link href="/registro">Registrate aqui</Link>
          </div>
        </form>
      </section>
    </main>
  );
}
