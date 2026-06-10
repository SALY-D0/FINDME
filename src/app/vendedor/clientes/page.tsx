import { Users } from "lucide-react";
import { PagePlaceholder } from "@/components/page-placeholder";

export default function SellerCustomersPage() {
  return (
    <PagePlaceholder
      eyebrow="Vendedor"
      title="Clientes"
      description="Base para leads, conversaciones, compradores frecuentes y seguimiento comercial del negocio."
      icon={Users}
    />
  );
}
