"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Bot, Box, ChartNoAxesCombined, Eye, Lightbulb, MessageCircle, PackagePlus, Rocket, Sparkles, TrendingUp } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { ensureUserProfile } from "@/lib/auth";
import { formatCurrency, type ProductRow } from "@/lib/products";

export function SellerDashboard() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [sellerName, setSellerName] = useState("Vendedor FindMe");

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const profile = await ensureUserProfile(supabase, user, "seller");
      setSellerName(profile?.nombre_completo || user.email?.split("@")[0] || "Vendedor FindMe");

      const { data } = await supabase
        .from("productos")
        .select("*")
        .eq("vendedor_id", user.id)
        .order("creado_en", { ascending: false });

      setProducts(data || []);
      setLoading(false);
    }

    loadDashboard();
  }, [supabase]);

  const activeProducts = products.filter((product) => product.estado === "disponible");
  const totalValue = products.reduce((sum, product) => sum + Number(product.precio || 0), 0);
  const simulatedViews = Math.max(420, products.length * 186 + 420);
  const simulatedLeads = Math.max(18, products.length * 5 + 18);
  const conversion = products.length ? Math.min(18, 4 + products.length * 1.3).toFixed(1) : "0.0";

  const topProducts = [...products]
    .sort((a, b) => Number(b.precio || 0) - Number(a.precio || 0))
    .slice(0, 4);

  return (
    <div className="seller-dashboard-page">
      <section className="seller-dashboard-hero">
        <div>
          <span className="eyebrow"><ChartNoAxesCombined size={16} /> Dashboard vendedor</span>
          <h1>Hola, {sellerName}</h1>
          <p>Monitorea publicaciones, leads, valor publicado y acciones recomendadas para mejorar tu negocio local.</p>
        </div>
        <div className="dashboard-actions">
          <Link className="primary-action" href="/vendedor/publicar-producto"><PackagePlus size={18} /> Publicar producto</Link>
          <Link className="secondary-action" href="/vendedor/autopublicador-ia"><Sparkles size={18} /> Auto Publicador IA</Link>
        </div>
      </section>

      <section className="seller-kpi-grid">
        <article><Box size={20} /><span>Productos activos</span><strong>{activeProducts.length}</strong></article>
        <article><Eye size={20} /><span>Vistas estimadas</span><strong>{simulatedViews.toLocaleString("es-MX")}</strong></article>
        <article><MessageCircle size={20} /><span>Leads</span><strong>{simulatedLeads}</strong></article>
        <article><TrendingUp size={20} /><span>Conversion</span><strong>{conversion}%</strong></article>
      </section>

      <div className="dashboard-main-grid">
        <section className="dashboard-panel performance-panel">
          <div className="panel-title-row">
            <div>
              <h2>Rendimiento semanal</h2>
              <p>{loading ? "Cargando datos..." : `Valor publicado: ${formatCurrency(totalValue)}`}</p>
            </div>
          </div>
          <div className="bar-chart" aria-label="Grafica simulada de rendimiento">
            {[42, 68, 54, 82, 63, 92, 74].map((height, index) => (
              <span key={index} style={{ height: `${height}%` }} />
            ))}
          </div>
        </section>

        <section className="dashboard-panel ai-panel">
          <div className="panel-title-row">
            <div>
              <h2>Recomendaciones IA</h2>
              <p>Acciones rapidas para vender mejor.</p>
            </div>
            <Bot size={22} />
          </div>
          <div className="recommendation-list">
            <article><Lightbulb size={18} /><span>Agrega fotos claras a productos sin imagen para mejorar confianza.</span></article>
            <article><Rocket size={18} /><span>Promociona productos arriba de $1,000 en carrusel PRO por 7 dias.</span></article>
            <article><Sparkles size={18} /><span>Usa Auto Publicador IA para generar titulos con categoria y zona.</span></article>
          </div>
        </section>

        <section className="dashboard-panel inventory-panel">
          <div className="panel-title-row">
            <div>
              <h2>Top productos</h2>
              <p>Ordenados por valor publicado.</p>
            </div>
            <Link href="/vendedor/productos">Ver todos</Link>
          </div>
          {topProducts.length ? topProducts.map((product) => (
            <article className="dashboard-product-item" key={product.id}>
              <div>
                <strong>{product.titulo || "Producto sin titulo"}</strong>
                <span>{product.categoria || "Otros"} · {product.estado || "sin estado"}</span>
              </div>
              <b>{formatCurrency(product.precio)}</b>
            </article>
          )) : <div className="empty-state">Publica tu primer producto para ver rendimiento.</div>}
        </section>

        <section className="dashboard-panel automation-panel">
          <h2>Centro de acciones</h2>
          <div className="action-grid">
            <Link href="/vendedor/publicar-producto"><PackagePlus size={18} /> Nueva publicacion</Link>
            <Link href="/vendedor/autopublicador-ia"><Sparkles size={18} /> Generar con IA</Link>
            <Link href="/chat"><MessageCircle size={18} /> Revisar mensajes</Link>
            <Link href="/vendedor/programadas"><Rocket size={18} /> Programar campana</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
