"use client";

/* eslint-disable @next/next/no-img-element */
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Save, Settings, Store, UserRound } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { persistAccountRole } from "@/lib/auth";
import { normalizeAccountRole, type AccountRole } from "@/lib/roles";
import {
  defaultLocalBusinessProfile,
  localProfileStorageKey,
  normalizeLocalProfile,
  slugifyLocalName,
  type LocalBusinessProfile
} from "@/lib/local-profile";
import { defaultUserAvatar, normalizeStoredUserProfile, userProfileStorageKey } from "@/lib/user-profile";
import { PlanGateNotice, PlanPill, useSellerPlan } from "@/components/seller/seller-plan-gate";
import styles from "./profile-experience.module.css";

type ProfileForm = {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  description: string;
  avatarUrl: string;
  role: AccountRole;
};

const defaultProfile: ProfileForm = {
  fullName: "Usuario FindMe",
  username: "findme_local",
  email: "",
  phone: "",
  description: "Perfil local en FindMe.",
  avatarUrl: defaultUserAvatar("findme_local"),
  role: "buyer"
};

export function SettingsPage() {
  const { allowed: canSaveLocal } = useSellerPlan("local_basico");
  const [profile, setProfile] = useState<ProfileForm>(defaultProfile);
  const [localProfile, setLocalProfile] = useState<LocalBusinessProfile>(defaultLocalBusinessProfile);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadSettings() {
      setProfile((current) => ({ ...current, role: normalizeAccountRole(window.localStorage.getItem("accountType")) }));

      try {
        const storedProfile = normalizeStoredUserProfile(JSON.parse(window.localStorage.getItem(userProfileStorageKey) || "null"));
        setProfile((current) => ({
          ...current,
          fullName: storedProfile.name || current.fullName,
          username: storedProfile.username || current.username,
          email: storedProfile.email || current.email,
          phone: storedProfile.phone || current.phone,
          description: storedProfile.description || current.description,
          avatarUrl: storedProfile.avatar || current.avatarUrl,
          role: storedProfile.role || current.role
        }));
      } catch {
        setProfile((current) => ({ ...current, avatarUrl: current.avatarUrl || defaultUserAvatar(current.email || current.username) }));
      }

      try {
        const stored = JSON.parse(window.localStorage.getItem(localProfileStorageKey) || "null") as Partial<LocalBusinessProfile> | null;
        if (stored) setLocalProfile(normalizeLocalProfile(stored));
      } catch {
        setLocalProfile(defaultLocalBusinessProfile);
      }

      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user }
        } = await supabase.auth.getUser();

        if (!user) return;

        const { data } = await supabase
          .from("usuarios")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        setProfile({
          fullName: data?.nombre_completo || String(user.user_metadata?.full_name || user.email?.split("@")[0] || ""),
          username: data?.username || user.email?.split("@")[0] || "",
          email: data?.email || user.email || "",
          phone: data?.telefono || "",
          description: data?.descripcion || "",
          avatarUrl: data?.avatar_url || String(user.user_metadata?.avatar_url || defaultUserAvatar(user.email || user.id)),
          role: normalizeAccountRole(data?.tipo_cuenta || user.user_metadata?.tipo_cuenta)
        });

        const { data: local } = await supabase
          .from("negocios_locales")
          .select("*")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();

        if (local) {
          setLocalProfile(normalizeLocalProfile({
            id: local.id,
            name: local.nombre || undefined,
            category: local.categoria || undefined,
            description: local.descripcion || undefined,
            municipality: local.municipio || undefined,
            rating: Number(local.calificacion || 4.8),
            logo: local.logo_url || undefined,
            banner: local.banner_url || undefined,
            phone: local.telefono || undefined,
            address: local.direccion || undefined,
            schedule: local.horario || undefined
          }));
        }
      } catch (error) {
        console.warn("Configuracion cargada en modo local:", error);
      }
    }

    void loadSettings();
  }, []);

  function updateProfile(field: keyof ProfileForm, value: string) {
    setProfile((current) => ({ ...current, [field]: field === "role" ? normalizeAccountRole(value) : value }));
  }

  function updateLocal(field: keyof LocalBusinessProfile, value: string) {
    setLocalProfile((current) => ({ ...current, [field]: value }));
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("Guardando cambios...");

    persistAccountRole(profile.role);
    const storedProfile = normalizeStoredUserProfile({
      name: profile.fullName || profile.username || "Usuario FindMe",
      username: profile.username,
      email: profile.email,
      phone: profile.phone,
      description: profile.description,
      avatar: profile.avatarUrl || defaultUserAvatar(profile.email || profile.username),
      role: profile.role
    });
    window.localStorage.setItem(userProfileStorageKey, JSON.stringify(storedProfile));
    window.dispatchEvent(new CustomEvent("findme:profile-change", { detail: storedProfile }));
    window.localStorage.setItem(localProfileStorageKey, JSON.stringify(localProfile));
    window.dispatchEvent(new CustomEvent("findme:local-profile-change", { detail: localProfile }));

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        await supabase.from("usuarios").upsert({
          id: user.id,
          nombre_completo: profile.fullName,
          email: profile.email || user.email,
          username: profile.username,
          telefono: profile.phone || null,
          descripcion: profile.description,
          avatar_url: profile.avatarUrl || null,
          tipo_cuenta: profile.role,
          calificacion: 5
        }, { onConflict: "id" });

        if (profile.role === "seller" && canSaveLocal) {
          const { data: existing } = await supabase
            .from("negocios_locales")
            .select("id")
            .eq("user_id", user.id)
            .limit(1)
            .maybeSingle();

          const payload = {
            user_id: user.id,
            nombre: localProfile.name,
            slug: slugifyLocalName(localProfile.name),
            descripcion: localProfile.description,
            categoria: localProfile.category,
            telefono: localProfile.phone,
            logo_url: localProfile.logo,
            banner_url: localProfile.banner,
            municipio: localProfile.municipality,
            direccion: localProfile.address,
            horario: localProfile.schedule,
            verificado: true,
            calificacion: localProfile.rating,
            estado: "activo"
          };

          if (existing?.id) {
            await supabase.from("negocios_locales").update(payload).eq("id", existing.id);
          } else {
            await supabase.from("negocios_locales").insert(payload);
          }
        }
      }

      setMessage(profile.role === "seller" && !canSaveLocal
        ? "Perfil guardado. Mejora a Local Basico para publicar cambios de Mi local."
        : "Cambios guardados correctamente.");
    } catch (error) {
      console.warn("Configuracion guardada solo localmente:", error);
      setMessage("Cambios guardados localmente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={styles.settingsPage}>
      <header className="seller-page-header">
        <div>
          <span className="eyebrow"><Settings size={16} /> Cuenta</span>
          <h1>Configuracion</h1>
          <p>Edita tu perfil, el tipo de cuenta y los datos publicos de tu local.</p>
        </div>
        <PlanPill requiredPlan="local_basico" />
      </header>

      <form className={styles.settingsLayout} onSubmit={saveSettings}>
        <section className={styles.settingsPanel}>
          <h2 className={styles.panelTitle}><UserRound size={19} /> Perfil</h2>
          <div className={styles.fieldGrid}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Nombre completo</span>
              <input value={profile.fullName} onChange={(event) => updateProfile("fullName", event.target.value)} />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Usuario</span>
              <input value={profile.username} onChange={(event) => updateProfile("username", event.target.value)} />
            </label>
          </div>
          <div className={styles.fieldGrid}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Correo</span>
              <input value={profile.email} onChange={(event) => updateProfile("email", event.target.value)} type="email" />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Telefono</span>
              <input value={profile.phone} onChange={(event) => updateProfile("phone", event.target.value)} />
            </label>
          </div>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Descripcion</span>
            <textarea value={profile.description} onChange={(event) => updateProfile("description", event.target.value)} />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Foto de perfil URL</span>
            <input value={profile.avatarUrl} onChange={(event) => updateProfile("avatarUrl", event.target.value)} placeholder="https://..." />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Tipo de cuenta</span>
            <select value={profile.role} onChange={(event) => updateProfile("role", event.target.value)}>
              <option value="buyer">Comprador</option>
              <option value="seller">Vendedor</option>
            </select>
          </label>
        </section>

        <section className={styles.settingsPanel}>
          <h2 className={styles.panelTitle}><Store size={19} /> Mi local</h2>
          <PlanGateNotice requiredPlan="local_basico" featureName="Mi local editable" />
          <div className={styles.fieldGrid}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Nombre del local</span>
              <input value={localProfile.name} onChange={(event) => updateLocal("name", event.target.value)} />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Categoria</span>
              <input value={localProfile.category} onChange={(event) => updateLocal("category", event.target.value)} />
            </label>
          </div>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Descripcion</span>
            <textarea value={localProfile.description} onChange={(event) => updateLocal("description", event.target.value)} />
          </label>
          <div className={styles.fieldGrid}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Municipio</span>
              <input value={localProfile.municipality} onChange={(event) => updateLocal("municipality", event.target.value)} />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Telefono local</span>
              <input value={localProfile.phone} onChange={(event) => updateLocal("phone", event.target.value)} />
            </label>
          </div>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Direccion</span>
            <input value={localProfile.address} onChange={(event) => updateLocal("address", event.target.value)} />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Horario</span>
            <input value={localProfile.schedule} onChange={(event) => updateLocal("schedule", event.target.value)} />
          </label>
          <div className={styles.fieldGrid}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Logo URL</span>
              <input value={localProfile.logo} onChange={(event) => updateLocal("logo", event.target.value)} />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Banner URL</span>
              <input value={localProfile.banner} onChange={(event) => updateLocal("banner", event.target.value)} />
            </label>
          </div>
          <div className={styles.localEditPreview}>
            <img src={localProfile.logo} alt={localProfile.name} />
            <div>
              <strong>{localProfile.name}</strong>
              <span>{localProfile.category} · {localProfile.municipality}</span>
            </div>
          </div>
        </section>

        <div className={styles.settingsActions}>
          <Link className="secondary-action" href="/perfil">Cancelar</Link>
          <Link className="secondary-action" href="/local">Ver local</Link>
          <button className="primary-action" type="submit" disabled={saving}><Save size={18} /> {saving ? "Guardando..." : "Guardar cambios"}</button>
        </div>
        {message ? <div className={`inline-message ${styles.settingsMessage}`}>{message}</div> : null}
      </form>
    </section>
  );
}
