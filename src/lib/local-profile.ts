export type LocalBusinessProfile = {
  id?: string;
  name: string;
  category: string;
  description: string;
  municipality: string;
  rating: number;
  logo: string;
  banner: string;
  phone: string;
  email: string;
  address: string;
  schedule: string;
};

export const localProfileStorageKey = "findmeLocalProfile";

export const defaultLocalBusinessProfile: LocalBusinessProfile = {
  name: "Tlapaleria Central Lopez",
  category: "Ferreteria y herramientas",
  description: "Negocio local verificado con herramientas, pintura y accesorios para reparaciones de casa, taller y pequenos comercios.",
  municipality: "Ciudad Lopez Mateos",
  rating: 4.8,
  logo: "https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?w=220&q=80",
  banner: "https://images.unsplash.com/photo-1586864387789-628af9feed72?w=1600&q=80",
  phone: "55 1842 9021",
  email: "contacto@tlapalerialopez.mx",
  address: "Av. Lopez Mateos, zona centro",
  schedule: "Lunes a sabado, 9:00 a 19:00"
};

export function normalizeLocalProfile(value: Partial<LocalBusinessProfile> | null | undefined): LocalBusinessProfile {
  return {
    ...defaultLocalBusinessProfile,
    ...value,
    rating: Number(value?.rating || defaultLocalBusinessProfile.rating)
  };
}

export function slugifyLocalName(value: string) {
  return String(value || "mi-local")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "mi-local";
}
