"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { Check, Eye, EyeOff, LoaderCircle, MapPin, ShoppingCart, Store } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { persistAccountRole } from "@/lib/auth";
import type { AccountRole } from "@/lib/roles";
import { Toast } from "@/components/toast";

export default function RegisterPage() {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [role, setRole] = useState<AccountRole>("buyer");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" }>({ message: "", type: "info" });

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") || "").trim();
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const location = String(form.get("location") || "").trim();
    const phone = String(form.get("phone") || "").trim();
    const username = String(form.get("username") || "").trim() || email.split("@")[0];
    const businessName = String(form.get("businessName") || "").trim();
    const businessCategory = String(form.get("businessCategory") || "").trim();
    const acceptedTerms = Boolean(form.get("terms"));

    if (!acceptedTerms) {
      setToast({ message: "Acepta los terminos para continuar.", type: "error" });
      return;
    }

    setLoading(true);
    setToast({ message: "Creando cuenta...", type: "info" });

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          username,
          tipo_cuenta: role,
          telefono: phone || null,
          ubicacion: location,
          business_name: businessName || null,
          business_category: businessCategory || null
        }
      }
    });

    if (error || !data.user) {
      setLoading(false);
      setToast({
        message: error?.message?.includes("already registered")
          ? "Este correo ya esta registrado. Intenta iniciar sesion."
          : error?.message || "No se pudo crear la cuenta.",
        type: "error"
      });
      return;
    }

    const { error: profileError } = await supabase.from("usuarios").upsert({
      id: data.user.id,
      nombre_completo: fullName,
      email,
      username,
      calificacion: 5,
      telefono: phone || null,
      tipo_cuenta: role,
      descripcion: role === "seller"
        ? `Vendedor local${businessName ? ` de ${businessName}` : ""} en FindMe.`
        : "Comprador local en FindMe."
    }, { onConflict: "id" });

    persistAccountRole(role);

    if (profileError) {
      setToast({
        message: "La cuenta se creo. El perfil se terminara de preparar al iniciar sesion.",
        type: "info"
      });
    } else {
      setToast({
        message: role === "seller" ? "Registro exitoso como vendedor." : "Registro exitoso como comprador.",
        type: "success"
      });
    }

    setLoading(false);
    router.push("/login");
  }

  return (
    <main className="auth-page">
      <section className="auth-shell register">
        <div className="auth-panel">
          <div className="auth-logo"><MapPin size={22} /> FindMe!</div>
          <h1>Unete a la comunidad</h1>
          <p>Registrate como comprador para explorar locales o como vendedor para administrar tu negocio y publicaciones.</p>
        </div>

        <form className="auth-card register-card" onSubmit={handleRegister}>
          <h2>Crear cuenta</h2>
          <p>Elige tu tipo de cuenta para personalizar tu experiencia</p>

          <div className="role-selector" aria-label="Tipo de cuenta">
            <button className={`role-card ${role === "buyer" ? "active" : ""}`} type="button" onClick={() => setRole("buyer")}>
              <span className="role-check"><Check size={14} /></span>
              <span className="role-icon"><ShoppingCart size={21} /></span>
              <strong>Comprador</strong>
              <small>Quiero explorar productos, negocios cercanos, mapa y recomendaciones.</small>
            </button>
            <button className={`role-card ${role === "seller" ? "active" : ""}`} type="button" onClick={() => setRole("seller")}>
              <span className="role-check"><Check size={14} /></span>
              <span className="role-icon"><Store size={21} /></span>
              <strong>Vendedor</strong>
              <small>Quiero publicar productos, ver metricas y administrar un local.</small>
            </button>
          </div>

          <div className="auth-grid">
            <label className="auth-field">Nombre completo<input name="fullName" placeholder="Ej. Rolando Silva" required /></label>
            <label className="auth-field">Correo electronico<input name="email" placeholder="correo@ejemplo.com" type="email" required /></label>
            <label className="auth-field">
              Contrasena
              <span className="password-row">
                <input name="password" minLength={6} placeholder="Minimo 6 caracteres" type={showPassword ? "text" : "password"} required />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label="Mostrar u ocultar contrasena">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            <label className="auth-field">Ubicacion<input name="location" placeholder="Ciudad o zona" required defaultValue="Ciudad Lopez Mateos" /></label>
            <label className="auth-field">Telefono<input name="phone" placeholder="5512345678" type="tel" /></label>
            <label className="auth-field">Nombre de usuario<input name="username" placeholder="rolando_silva" /></label>
          </div>

          {role === "seller" ? (
            <div className="seller-extra-box">
              <h3>Datos iniciales de vendedor</h3>
              <div className="auth-grid">
                <label className="auth-field">Nombre del negocio<input name="businessName" placeholder="Ej. Tlapaleria Silva" /></label>
                <label className="auth-field">Categoria principal
                  <select name="businessCategory" defaultValue="">
                    <option value="">Selecciona una categoria</option>
                    <option value="Tlapaleria">Tlapaleria</option>
                    <option value="Ferreteria">Ferreteria</option>
                    <option value="Papeleria">Papeleria</option>
                    <option value="Tecnologia">Tecnologia</option>
                    <option value="Hogar">Hogar</option>
                    <option value="Comida">Comida</option>
                    <option value="Automotriz">Automotriz</option>
                    <option value="Mascotas">Mascotas</option>
                  </select>
                </label>
              </div>
            </div>
          ) : null}

          <label className="terms-row">
            <input name="terms" type="checkbox" />
            Acepto los Terminos de Servicio y la Politica de Privacidad
          </label>

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? <LoaderCircle className="spin" size={18} /> : null}
            {loading ? "Creando cuenta..." : "Crear cuenta"}
          </button>

          <Toast message={toast.message} type={toast.type} />

          <div className="auth-footer">
            Ya tienes cuenta? <Link href="/login">Inicia sesion</Link>
          </div>
        </form>
      </section>
    </main>
  );
}
