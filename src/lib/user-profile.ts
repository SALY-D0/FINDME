import type { AccountRole } from "@/lib/roles";

export type StoredUserProfile = {
  name: string;
  username?: string;
  email?: string;
  phone?: string;
  description?: string;
  avatar: string;
  role?: AccountRole;
};

export const userProfileStorageKey = "findmeUserProfile";

export function defaultUserAvatar(seed = "findme") {
  return `https://i.pravatar.cc/200?u=${encodeURIComponent(seed || "findme")}`;
}

export function normalizeStoredUserProfile(value?: Partial<StoredUserProfile> | null): StoredUserProfile {
  const name = String(value?.name || value?.username || "Usuario FindMe");
  const email = String(value?.email || "");

  return {
    name,
    username: value?.username || "",
    email,
    phone: value?.phone || "",
    description: value?.description || "",
    avatar: value?.avatar || defaultUserAvatar(email || name),
    role: value?.role
  };
}
