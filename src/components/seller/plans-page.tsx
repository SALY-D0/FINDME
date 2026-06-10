"use client";

import { useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, BarChart3, Bot, Bolt, CalendarClock, Crown, Gem, Layers, Megaphone, Package, Puzzle, Send, Sparkles, Store, X } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  formatPlanPrice,
  sellerAddons,
  sellerPlans,
  type SellerPlanCode,
  type SellerPlanGroup
} from "@/lib/seller-plans";
import { persistSellerPlan, useSellerPlan } from "@/components/seller/seller-plan-gate";

type PlanFilter = "all" | SellerPlanGroup;

const filterOptions: Array<{ id: PlanFilter; icon: LucideIcon; label: string }> = [
  { id: "all", icon: Layers, label: "Todos" },
  { id: "starter", icon: Store, label: "Inicio" },
  { id: "growth", icon: Bolt, label: "Crecimiento" },
  { id: "premium", icon: Gem, label: "Premium" }
];

const addonIcons: Record<string, LucideIcon> = {
  autopublicador_ia: Sparkles,
  banners_ia: Megaphone,
  publicaciones_programadas: CalendarClock,
  plantillas_ia: Bot,
  leads_dashboard: BarChart3
};

export function PlansPage() {
  const { plan: currentPlan, refresh } = useSellerPlan("gratis");
  const [filter, setFilter] = useState<PlanFilter>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [targetPlan, setTargetPlan] = useState<SellerPlanCode>("local_pro");
  const [selectedAddons, setSelectedAddons] = useState<string[]>(["autopublicador_ia"]);
  const [upgradeMessage, setUpgradeMessage] = useState("");
  const [toast, setToast] = useState("");

  const visiblePlans = useMemo(
    () => sellerPlans.filter((plan) => filter === "all" || plan.group === filter),
    [filter]
  );

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  async function findPlanId(code: SellerPlanCode) {
    try {
      const supabase = createSupabaseBrowserClient();
      const { data } = await supabase
        .from("planes_suscripcion")
        .select("id")
        .eq("codigo", code)
        .maybeSingle();

      return data?.id || null;
    } catch {
      return null;
    }
  }

  async function saveDemoSubscription(userId: string, code: SellerPlanCode) {
    const planId = await findPlanId(code);
    const payload = {
      user_id: userId,
      plan_id: planId,
      codigo_plan: code,
      estado: "demo",
      inicio: new Date().toISOString()
    };

    const { error: upsertError } = await createSupabaseBrowserClient()
      .from("suscripciones_usuario")
      .upsert(payload, { onConflict: "user_id" });

    if (!upsertError) return;

    const supabase = createSupabaseBrowserClient();
    const { data: existing } = await supabase
      .from("suscripciones_usuario")
      .select("id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      const { error: updateError } = await supabase
        .from("suscripciones_usuario")
        .update({
          plan_id: planId,
          codigo_plan: code,
          estado: "demo",
          inicio: new Date().toISOString()
        })
        .eq("id", existing.id);

      if (updateError) throw updateError;
      return;
    }

    const { error: insertError } = await supabase
      .from("suscripciones_usuario")
      .insert(payload);

    if (insertError) throw insertError;
  }

  async function activatePlan(code: SellerPlanCode) {
    persistSellerPlan(code);

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        await saveDemoSubscription(user.id, code);
      }
    } catch (error) {
      console.warn("Plan activado solo localmente:", error);
    }

    await refresh();
    showToast(`Plan ${sellerPlans.find((item) => item.code === code)?.name || code} activo en modo demo.`);
  }

  function openUpgrade(planCode: SellerPlanCode = "local_pro", addon?: string) {
    setTargetPlan(planCode);
    setSelectedAddons(addon ? [addon] : ["autopublicador_ia"]);
    setModalOpen(true);
  }

  function requestPlan(code: SellerPlanCode) {
    if (code === "gratis" || code === "local_basico") {
      void activatePlan(code);
      return;
    }

    openUpgrade(code);
  }

  async function submitUpgrade() {
    if (!selectedAddons.length) {
      showToast("Selecciona al menos una mejora.");
      return;
    }

    persistSellerPlan(targetPlan);

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        await supabase.from("solicitudes_mejora_suscripcion").insert({
          user_id: user.id,
          plan_actual_codigo: currentPlan,
          plan_objetivo_codigo: targetPlan,
          extras: selectedAddons,
          mensaje: upgradeMessage || null,
          estado: "pendiente"
        });

        await saveDemoSubscription(user.id, targetPlan);
      }
    } catch (error) {
      console.warn("Solicitud de mejora guardada solo localmente:", error);
    }

    await refresh();
    persistSellerPlan(targetPlan);
    setModalOpen(false);
    showToast(`Solicitud para ${targetPlan === "premium_zona" ? "Premium Zona" : "Local Pro"} enviada y activada en demo.`);
  }

  return (
    <div className="plans-page">
      <section className="plans-hero">
        <div>
          <span className="plans-kicker"><Crown size={16} /> Plataforma de crecimiento local</span>
          <h1>Planes para vender mas cerca de tu zona</h1>
          <p>Elige el nivel de visibilidad, automatizacion y analitica que necesita tu negocio dentro de FindMe!.</p>
        </div>
        <div className="plans-hero-panel">
          <article><span>Plan actual</span><strong>{sellerPlans.find((item) => item.code === currentPlan)?.name || "Gratis"}</strong><small>sincronizado local/Supabase</small></article>
          <article className="accent"><span>PRO</span><strong>IA</strong><small>Herramientas desbloqueables</small></article>
        </div>
      </section>

      <section className="plans-toolbar" aria-label="Filtros de planes">
        {filterOptions.map(({ id, icon: Icon, label }) => (
          <button className={`plan-filter ${filter === id ? "active" : ""}`} key={id} type="button" onClick={() => setFilter(id)}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </section>

      <section className="plans-grid">
        {visiblePlans.map((plan) => (
          <article className={`plan-card ${plan.featured ? "featured" : ""} ${plan.premium ? "premium" : ""}`} key={plan.code}>
            <span className="plan-badge">{plan.code === currentPlan ? "Activo" : plan.featured ? "IA incluida" : plan.premium ? "Premium" : "Basico"}</span>
            <div>
              <h2>{plan.name}</h2>
              <p>{plan.description}</p>
            </div>
            <div className="plan-price"><strong>{formatPlanPrice(plan.price)}</strong><span>/ mes</span></div>
            <div className="plan-limit"><Package size={16} /> {plan.limit >= 500 ? "Productos de alto volumen" : `Hasta ${plan.limit} productos`}</div>
            <ul>
              {plan.features.map((feature) => <li key={feature}><Sparkles size={15} /> {feature}</li>)}
            </ul>
            <button type="button" onClick={() => requestPlan(plan.code)}>
              {plan.code === currentPlan ? "Reactivar demo" : plan.code === "gratis" ? "Activar gratis" : plan.code === "local_basico" ? "Elegir Basico" : "Solicitar mejora"} <ArrowRight size={16} />
            </button>
          </article>
        ))}
      </section>

      <section className="plan-addons">
        <div className="section-heading">
          <span className="plans-kicker"><Puzzle size={16} /> Mejoras para plan Basico</span>
          <h2>Agrega herramientas cuando tu negocio las necesite</h2>
        </div>
        <div className="addons-grid">
          {sellerAddons.map((addon) => {
            const Icon = addonIcons[addon.id] || Sparkles;
            return (
              <button className="addon-card" key={addon.id} type="button" onClick={() => openUpgrade(addon.requiredPlan, addon.id)}>
                <Icon size={21} />
                <strong>{addon.title}</strong>
                <span>{addon.text}</span>
              </button>
            );
          })}
        </div>
      </section>

      {modalOpen ? (
        <div className="upgrade-modal show" role="presentation" onClick={(event) => {
          if (event.currentTarget === event.target) setModalOpen(false);
        }}>
          <div className="upgrade-dialog" role="dialog" aria-modal="true" aria-labelledby="upgradeTitle">
            <button className="modal-close" type="button" onClick={() => setModalOpen(false)} aria-label="Cerrar"><X size={18} /></button>
            <span className="plans-kicker"><Crown size={16} /> Mejora de suscripcion</span>
            <h2 id="upgradeTitle">{targetPlan === "premium_zona" ? "Mejorar a Premium Zona" : "Mejorar a Local Pro"}</h2>
            <p>Selecciona las herramientas que quieres agregar. Guardaremos la solicitud y dejaremos el modo demo activo para continuar probando.</p>
            <div className="modal-addon-list">
              {sellerAddons.map((addon) => (
                <label key={addon.id}>
                  <input
                    checked={selectedAddons.includes(addon.id)}
                    type="checkbox"
                    value={addon.id}
                    onChange={(event) => {
                      setSelectedAddons((current) => event.target.checked
                        ? [...current, addon.id]
                        : current.filter((item) => item !== addon.id));
                    }}
                  />
                  {addon.title}
                </label>
              ))}
            </div>
            <textarea value={upgradeMessage} onChange={(event) => setUpgradeMessage(event.target.value)} placeholder="Notas para FindMe!, por ejemplo: quiero probar IA por 30 dias." rows={3} />
            <div className="modal-actions">
              <button className="secondary-action" type="button" onClick={() => setModalOpen(false)}>Cancelar</button>
              <button className="primary-action" type="button" onClick={submitUpgrade}><Send size={16} /> Solicitar mejora</button>
            </div>
          </div>
        </div>
      ) : null}
      {toast ? <div className="floating-toast">{toast}</div> : null}
    </div>
  );
}
