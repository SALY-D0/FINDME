"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Crown, LockKeyhole, Sparkles } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import {
  highestSellerPlan,
  meetsSellerPlan,
  normalizeSellerPlan,
  sellerPlanLabels,
  type SellerPlanCode
} from "@/lib/seller-plans";
import styles from "./seller-experience.module.css";

type PlanGateNoticeProps = {
  requiredPlan?: SellerPlanCode;
  featureName: string;
};

function readStoredPlan() {
  if (typeof window === "undefined") return "gratis" as SellerPlanCode;
  return normalizeSellerPlan(window.localStorage.getItem("findmeSellerPlan") || window.localStorage.getItem("sellerPlan"));
}

export function persistSellerPlan(plan: SellerPlanCode) {
  window.localStorage.setItem("findmeSellerPlan", plan);
  window.localStorage.setItem("sellerPlan", plan);
  window.dispatchEvent(new CustomEvent("findme:plan-change", { detail: { plan } }));
}

export function useSellerPlan(requiredPlan: SellerPlanCode = "local_pro") {
  const [plan, setPlan] = useState<SellerPlanCode>(() => readStoredPlan());
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const storedPlan = readStoredPlan();
    setPlan(storedPlan);

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from("suscripciones_usuario")
        .select("codigo_plan,estado")
        .eq("user_id", user.id)
        .in("estado", ["activa", "demo"])
        .order("inicio", { ascending: false, nullsFirst: false })
        .order("creado_en", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();

      if (data?.codigo_plan) {
        const remotePlan = normalizeSellerPlan(data.codigo_plan);
        const resolvedPlan = highestSellerPlan(storedPlan, remotePlan);
        persistSellerPlan(resolvedPlan);
        setPlan(resolvedPlan);
      }
    } catch (error) {
      console.warn("No se pudo sincronizar el plan del vendedor:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void refresh();
    });

    function syncPlan() {
      setPlan(readStoredPlan());
    }

    window.addEventListener("storage", syncPlan);
    window.addEventListener("findme:plan-change", syncPlan);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("storage", syncPlan);
      window.removeEventListener("findme:plan-change", syncPlan);
    };
  }, [refresh]);

  const allowed = useMemo(() => meetsSellerPlan(requiredPlan, plan), [plan, requiredPlan]);

  return {
    allowed,
    loading,
    plan,
    planLabel: sellerPlanLabels[plan],
    requiredPlan,
    requiredPlanLabel: sellerPlanLabels[requiredPlan],
    refresh
  };
}

export function PlanGateNotice({ requiredPlan = "local_pro", featureName }: PlanGateNoticeProps) {
  const { allowed, loading, planLabel, requiredPlanLabel } = useSellerPlan(requiredPlan);

  if (allowed) return null;

  return (
    <section className={styles.gateNotice}>
      <span className={styles.gateIcon}><LockKeyhole size={18} /></span>
      <div>
        <strong>{featureName} requiere {requiredPlanLabel}</strong>
        <p>{loading ? "Validando tu plan..." : `Tu plan actual es ${planLabel}. Puedes solicitar la mejora desde Planes.`}</p>
      </div>
      <Link className={styles.gateLink} href="/vendedor/planes"><Crown size={17} /> Ver planes</Link>
    </section>
  );
}

export function PlanPill({ requiredPlan = "local_pro" }: { requiredPlan?: SellerPlanCode }) {
  const { allowed, loading, planLabel, requiredPlanLabel } = useSellerPlan(requiredPlan);

  return (
    <span className={`${styles.planPill} ${allowed ? styles.enabled : styles.locked}`}>
      {allowed ? <Sparkles size={15} /> : <LockKeyhole size={15} />}
      {loading ? "Validando plan" : allowed ? `${planLabel} activo` : `Requiere ${requiredPlanLabel}`}
    </span>
  );
}
