export type AccountRole = "buyer" | "seller";

const sellerAliases = new Set(["seller", "vendedor", "business", "negocio", "local"]);

export function normalizeAccountRole(value: unknown): AccountRole {
  const role = String(value || "buyer").toLowerCase().trim();
  return sellerAliases.has(role) ? "seller" : "buyer";
}

export function getRoleLabel(role: AccountRole) {
  return role === "seller" ? "Vendedor" : "Comprador";
}
