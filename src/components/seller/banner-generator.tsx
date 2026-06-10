"use client";

/* eslint-disable @next/next/no-img-element */
import { FormEvent, useEffect, useState } from "react";
import { Download, ImagePlus, LoaderCircle, Palette, Sparkles, UploadCloud } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { localProfileStorageKey, normalizeLocalProfile } from "@/lib/local-profile";
import { PlanGateNotice, PlanPill, useSellerPlan } from "@/components/seller/seller-plan-gate";
import styles from "./seller-experience.module.css";

type BannerFormat = "wide" | "square" | "story";

type BannerHistoryItem = {
  id: string;
  title: string;
  subtitle: string;
  format: BannerFormat;
  color: string;
  imageUrl: string;
  provider: string;
  promptUsed: string;
  createdAt: string;
};

type GeneratedBanner = BannerHistoryItem & {
  bannerId: string;
};

const colorOptions = ["#2563eb", "#10b981", "#ef4444", "#f59e0b", "#7c3aed", "#0f172a"];

export function BannerGenerator() {
  const { allowed } = useSellerPlan("local_pro");
  const [title, setTitle] = useState("Promocion especial de temporada");
  const [subtitle, setSubtitle] = useState("Solo esta semana");
  const [prompt, setPrompt] = useState("Oferta local para atraer compradores cercanos");
  const [business, setBusiness] = useState("Mi negocio FindMe");
  const [format, setFormat] = useState<BannerFormat>("wide");
  const [color, setColor] = useState(colorOptions[0]);
  const [generatedBanner, setGeneratedBanner] = useState<GeneratedBanner | null>(null);
  const [history, setHistory] = useState<BannerHistoryItem[]>(() => {
    if (typeof window === "undefined") return [];

    try {
      return JSON.parse(window.localStorage.getItem("findmeGeneratedBanners") || "[]") as BannerHistoryItem[];
    } catch {
      return [];
    }
  });
  const [message, setMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    async function loadBusinessName() {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: local } = await supabase
          .from("negocios_locales")
          .select("nombre")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();

        if (local?.nombre) setBusiness(local.nombre);
      } catch {
        // El nombre manual sigue siendo suficiente para generar el banner.
      }
    }

    loadBusinessName();
  }, []);

  function addToHistory(item: GeneratedBanner) {
    const historyItem: BannerHistoryItem = {
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      format: item.format,
      color: item.color,
      imageUrl: item.imageUrl,
      provider: item.provider,
      promptUsed: item.promptUsed,
      createdAt: item.createdAt
    };
    const nextHistory = [historyItem, ...history.filter((banner) => banner.imageUrl !== item.imageUrl)].slice(0, 8);
    setHistory(nextHistory);
    window.localStorage.setItem("findmeGeneratedBanners", JSON.stringify(nextHistory));
  }

  async function generateBanner(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!allowed) {
      setMessage("Mejora a Local Pro para generar banners IA.");
      return;
    }

    setIsGenerating(true);
    setMessage("Generando banner con IA...");

    try {
      const response = await fetch("/api/ai/banner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subtitle,
          prompt,
          business,
          format,
          color
        })
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error || "No se pudo generar el banner.");
      }

      const item: GeneratedBanner = {
        id: payload.bannerId,
        bannerId: payload.bannerId,
        title,
        subtitle,
        format,
        color,
        imageUrl: payload.bannerUrl,
        provider: payload.provider || "n8n",
        promptUsed: payload.promptUsed || prompt,
        createdAt: payload.generatedAt || new Date().toISOString()
      };
      setGeneratedBanner(item);
      addToHistory(item);
      setMessage("Banner generado y guardado. Puedes aplicarlo a tu local o descargarlo.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo generar el banner.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function applyToLocal() {
    if (!generatedBanner) {
      setMessage("Primero genera un banner.");
      return;
    }

    setIsApplying(true);
    setMessage("Actualizando portada del local...");

    try {
      const response = await fetch("/api/ai/banner", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bannerId: generatedBanner.bannerId,
          bannerUrl: generatedBanner.imageUrl
        })
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error || "No se pudo aplicar el banner.");
      }

      try {
        const stored = normalizeLocalProfile(JSON.parse(window.localStorage.getItem(localProfileStorageKey) || "null"));
        window.localStorage.setItem(localProfileStorageKey, JSON.stringify({ ...stored, banner: payload.bannerUrl }));
        window.dispatchEvent(new CustomEvent("findme:local-profile-change", { detail: { ...stored, banner: payload.bannerUrl } }));
      } catch {
        // La base de datos ya quedo actualizada; el cache local se refrescara al volver a cargar.
      }

      setMessage("Banner aplicado como portada de tu local.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo aplicar el banner.");
    } finally {
      setIsApplying(false);
    }
  }

  async function downloadBanner() {
    if (!generatedBanner?.imageUrl) {
      setMessage("Primero genera un banner.");
      return;
    }

    try {
      const response = await fetch(generatedBanner.imageUrl);
      const blob = await response.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `findme-banner-${generatedBanner.format}.png`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch {
      window.open(generatedBanner.imageUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <section className={styles.sellerToolPage}>
      <header className="seller-page-header">
        <div>
          <span className="eyebrow"><ImagePlus size={16} /> IA vendedor</span>
          <h1>Banners IA</h1>
          <p>Crea banners para promociones, locales y campanas dentro del marketplace.</p>
        </div>
        <PlanPill requiredPlan="local_pro" />
      </header>

      <PlanGateNotice featureName="Banners IA" requiredPlan="local_pro" />

      <div className={`${styles.toolWorkbench} ${styles.bannerWorkbench}`}>
        <form className={styles.toolPanel} onSubmit={generateBanner}>
          <h2 className={styles.panelTitle}><Sparkles size={19} /> Generador</h2>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Titulo principal</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Subtitulo opcional</span>
            <input value={subtitle} onChange={(event) => setSubtitle(event.target.value)} placeholder="Ej. Solo esta semana" />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Prompt de intencion</span>
            <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Negocio</span>
            <input value={business} onChange={(event) => setBusiness(event.target.value)} />
          </label>
          <div className={styles.fieldGrid}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Formato</span>
              <select value={format} onChange={(event) => setFormat(event.target.value as BannerFormat)}>
                <option value="wide">Horizontal</option>
                <option value="square">Cuadrado</option>
                <option value="story">Historia</option>
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Color</span>
              <select value={color} onChange={(event) => setColor(event.target.value)}>
                {colorOptions.map((option) => <option value={option} key={option}>{option}</option>)}
              </select>
            </label>
          </div>
          <div className={styles.colorRow}>
            {colorOptions.map((option) => (
              <button className={`${styles.colorSwatch} ${option === color ? styles.active : ""}`} key={option} type="button" onClick={() => setColor(option)} style={{ backgroundColor: option }} aria-label={`Usar color ${option}`} />
            ))}
          </div>
          <button className="primary-action full" type="submit" disabled={!allowed || isGenerating}>
            {isGenerating ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}
            {isGenerating ? "Generando..." : "Generar banner IA"}
          </button>
          {message ? <div className="inline-message">{message}</div> : null}
        </form>

        <section className={styles.previewPanel}>
          <h2 className={styles.panelTitle}><Palette size={19} /> Vista previa</h2>
          {generatedBanner?.imageUrl ? (
            <>
              <img className={styles.previewImage} src={generatedBanner.imageUrl} alt="Banner generado" />
              <div className={styles.bannerActions}>
                <button className="primary-action" type="button" onClick={applyToLocal} disabled={isApplying}>
                  {isApplying ? <LoaderCircle className="spin" size={18} /> : <UploadCloud size={18} />}
                  {isApplying ? "Aplicando..." : "Usar como portada del local"}
                </button>
                <button className="secondary-action" type="button" onClick={downloadBanner}>
                  <Download size={18} /> Descargar para uso personal
                </button>
              </div>
              <p className={styles.mutedCopy}>Proveedor: {generatedBanner.provider} · {new Date(generatedBanner.createdAt).toLocaleString("es-MX")}</p>
            </>
          ) : (
            <div className="empty-state">Genera un banner para ver la vista previa.</div>
          )}
          <div className={styles.toolHistory}>
            <h3>Historial local</h3>
            <div className={styles.historyGrid}>
              {history.length ? history.map((item) => (
                <button
                  className={styles.historyButton}
                  key={item.id}
                  type="button"
                  onClick={() => setGeneratedBanner({
                    ...item,
                    bannerId: item.id
                  })}
                >
                  <img src={item.imageUrl} alt={item.title} />
                  <span>{item.title}</span>
                </button>
              )) : <p className={styles.mutedCopy}>Aun no hay banners guardados.</p>}
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
