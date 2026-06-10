import type { SupabaseClient, User } from "@supabase/supabase-js";
import { normalizeAccountRole, type AccountRole } from "@/lib/roles";
import type { Database } from "@/lib/supabase/types";

type FindMeSupabaseClient = SupabaseClient<Database>;

export type UserProfile = Database["public"]["Tables"]["usuarios"]["Row"];

export function getRoleFromProfile(profile: Pick<UserProfile, "tipo_cuenta"> | null, user?: User | null): AccountRole {
  return normalizeAccountRole(profile?.tipo_cuenta || user?.user_metadata?.tipo_cuenta || "buyer");
}

export async function fetchUserProfile(supabase: FindMeSupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("usuarios")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.warn("No se pudo cargar el perfil:", error);
    return null;
  }

  return data;
}

export async function ensureUserProfile(supabase: FindMeSupabaseClient, user: User, preferredRole?: AccountRole) {
  const existing = await fetchUserProfile(supabase, user.id);
  if (existing) return existing;

  const role = preferredRole || normalizeAccountRole(user.user_metadata?.tipo_cuenta);
  const email = user.email || "";
  const name = String(user.user_metadata?.full_name || email.split("@")[0] || "Usuario FindMe");

  const { data, error } = await supabase
    .from("usuarios")
    .insert({
      id: user.id,
      nombre_completo: name,
      email,
      username: String(user.user_metadata?.username || email.split("@")[0] || ""),
      avatar_url: user.user_metadata?.avatar_url ? String(user.user_metadata.avatar_url) : null,
      calificacion: 5,
      tipo_cuenta: role,
      telefono: user.user_metadata?.telefono ? String(user.user_metadata.telefono) : null,
      descripcion: role === "seller" ? "Vendedor local en FindMe." : "Comprador local en FindMe."
    })
    .select()
    .maybeSingle();

  if (error) {
    console.warn("No se pudo crear el perfil automaticamente:", error);
    return null;
  }

  return data;
}

export function persistAccountRole(role: AccountRole) {
  window.localStorage.setItem("accountType", role);
  window.localStorage.setItem("canSell", role === "seller" ? "true" : "false");
  document.cookie = `findmeRole=${role}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new CustomEvent("findme:role-change", { detail: { role } }));
}
