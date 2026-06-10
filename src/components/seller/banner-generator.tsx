"use client";

/* eslint-disable @next/next/no-img-element */
import { useMemo, useState } from "react";
import { Download, ImagePlus, Palette, Save, Sparkles } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { PlanGateNotice, PlanPill, useSellerPlan } from "@/components/seller/seller-plan-gate";
import styles from "./seller-experience.module.css";

type BannerFormat = "wide" | "square" | "story";

type BannerHistoryItem = {
  id: string;
  title: string;
  subtitle: string;
  format: BannerFormat;
  color: string;
  svg: string;
  createdAt: string;
};

const colorOptions = ["#2563eb", "#10b981", "#ef4444", "#f59e0b", "#7c3aed", "#0f172a"];

function escapeSvg(value = "") {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&apos;"
  }[char] || char));
}

function getSize(format: BannerFormat) {
  if (format === "story") return { width: 1080, height: 1920 };
  if (format === "square") return { width: 1080, height: 1080 };
  return { width: 1600, height: 720 };
}

function wrapText(value: string, maxChars: number) {
  const words = value.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
      return;
    }

    current = next;
  });

  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function inferSubtitle(prompt: string, fallback: string) {
  const normalized = prompt.toLowerCase();
  if (normalized.includes("descuento") || normalized.includes("oferta")) return "Oferta local por tiempo limitado";
  if (normalized.includes("nuevo")) return "Nuevo en FindMe cerca de tu zona";
  if (normalized.includes("servicio")) return "Servicio confiable para compradores locales";
  return fallback || "Encuentra este negocio en FindMe!";
}

function makeBannerSvg(input: {
  title: string;
  subtitle: string;
  prompt: string;
  format: BannerFormat;
  color: string;
  business: string;
}) {
  const size = getSize(input.format);
  const titleLines = wrapText(input.title || "Promocion FindMe", input.format === "story" ? 22 : 34);
  const subtitle = inferSubtitle(input.prompt, input.subtitle);
  const titleFont = input.format === "story" ? 76 : input.format === "square" ? 70 : 64;
  const subtitleFont = input.format === "story" ? 34 : 28;
  const left = input.format === "story" ? 82 : 86;
  const top = input.format === "story" ? 520 : input.format === "square" ? 330 : 180;
  const lineGap = titleFont * 1.05;
  const accent = input.color;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}">
  <defs>
    <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#0f172a"/>
      <stop offset="0.62" stop-color="${escapeSvg(accent)}"/>
      <stop offset="1" stop-color="#111827"/>
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="28%" r="55%">
      <stop offset="0" stop-color="rgba(255,255,255,.38)"/>
      <stop offset="1" stop-color="rgba(255,255,255,0)"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#bg)"/>
  <rect width="100%" height="100%" fill="url(#glow)"/>
  <circle cx="${size.width - 170}" cy="${input.format === "story" ? 360 : 130}" r="${input.format === "story" ? 270 : 190}" fill="rgba(255,255,255,.13)"/>
  <circle cx="${size.width - 120}" cy="${input.format === "story" ? 1550 : size.height - 90}" r="${input.format === "story" ? 220 : 130}" fill="rgba(255,255,255,.08)"/>
  <text x="${left}" y="${input.format === "story" ? 190 : 96}" fill="rgba(255,255,255,.86)" font-family="Inter, Arial, sans-serif" font-size="26" font-weight="800">FindMe! Local</text>
  <text x="${left}" y="${input.format === "story" ? 250 : 138}" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="900">${escapeSvg(input.business || "Negocio local")}</text>
  ${titleLines.map((line, index) => `<text x="${left}" y="${top + index * lineGap}" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="${titleFont}" font-weight="900">${escapeSvg(line)}</text>`).join("")}
  <text x="${left}" y="${top + titleLines.length * lineGap + 44}" fill="rgba(255,255,255,.88)" font-family="Inter, Arial, sans-serif" font-size="${subtitleFont}" font-weight="650">${escapeSvg(subtitle)}</text>
  <rect x="${left}" y="${top + titleLines.length * lineGap + 92}" width="${input.format === "story" ? 420 : 360}" height="74" rx="24" fill="#ffffff"/>
  <text x="${left + 34}" y="${top + titleLines.length * lineGap + 140}" fill="${escapeSvg(accent)}" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="900">Ver en FindMe</text>
</svg>`;
}

function svgDataUrl(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function BannerGenerator() {
  const { allowed } = useSellerPlan("local_pro");
  const [title, setTitle] = useState("Promocion especial de temporada");
  const [subtitle, setSubtitle] = useState("");
  const [prompt, setPrompt] = useState("Oferta local para atraer compradores cercanos");
  const [business, setBusiness] = useState("Mi negocio FindMe");
  const [format, setFormat] = useState<BannerFormat>("wide");
  const [color, setColor] = useState(colorOptions[0]);
  const [generatedSvg, setGeneratedSvg] = useState("");
  const [history, setHistory] = useState<BannerHistoryItem[]>(() => {
    if (typeof window === "undefined") return [];

    try {
      return JSON.parse(window.localStorage.getItem("findmeGeneratedBanners") || "[]") as BannerHistoryItem[];
    } catch {
      return [];
    }
  });
  const [message, setMessage] = useState("");

  const previewSrc = useMemo(() => generatedSvg ? svgDataUrl(generatedSvg) : "", [generatedSvg]);

  function generateBanner() {
    if (!allowed) {
      setMessage("Mejora a Local Pro para generar banners IA.");
      return "";
    }

    const svg = makeBannerSvg({ title, subtitle, prompt, format, color, business });
    setGeneratedSvg(svg);
    setMessage("Banner IA generado. Puedes guardarlo o descargarlo.");
    return svg;
  }

  async function saveBanner() {
    const svg = generatedSvg || generateBanner();
    if (!svg || !allowed) return;

    const item: BannerHistoryItem = {
      id: crypto.randomUUID(),
      title,
      subtitle: inferSubtitle(prompt, subtitle),
      format,
      color,
      svg,
      createdAt: new Date().toISOString()
    };

    const nextHistory = [item, ...history].slice(0, 8);
    setHistory(nextHistory);
    window.localStorage.setItem("findmeGeneratedBanners", JSON.stringify(nextHistory));

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        const { data: local } = await supabase
          .from("negocios_locales")
          .select("id")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();

        await supabase.from("banners_ia").insert({
          user_id: user.id,
          negocio_id: local?.id || null,
          titulo: title,
          subtitulo: item.subtitle,
          formato: format,
          color_principal: color,
          prompt,
          imagen_svg: svg,
          estado: "borrador"
        });

        await supabase.from("anuncios_banners").insert({
          negocio_id: local?.id || null,
          titulo: title,
          subtitulo: item.subtitle,
          imagen_url: svgDataUrl(svg),
          enlace_url: "/local",
          cta_text: "Ver local",
          estado: "borrador"
        });
      }
    } catch (error) {
      console.warn("Banner guardado solo localmente:", error);
    }

    setMessage("Banner guardado en historial.");
  }

  function downloadBanner() {
    const svg = generatedSvg || generateBanner();
    if (!svg) return;

    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    link.download = "findme-banner-ia.svg";
    link.click();
    URL.revokeObjectURL(link.href);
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
        <form className={styles.toolPanel} onSubmit={(event) => { event.preventDefault(); generateBanner(); }}>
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
          <button className="primary-action full" type="submit" disabled={!allowed}><Sparkles size={18} /> Generar banner</button>
          <button className="secondary-action full" type="button" onClick={saveBanner} disabled={!allowed}><Save size={18} /> Guardar</button>
          <button className="secondary-action full" type="button" onClick={downloadBanner} disabled={!allowed}><Download size={18} /> Descargar SVG</button>
          {message ? <div className="inline-message">{message}</div> : null}
        </form>

        <section className={styles.previewPanel}>
          <h2 className={styles.panelTitle}><Palette size={19} /> Vista previa</h2>
          {previewSrc ? <img className={styles.previewImage} src={previewSrc} alt="Banner generado" /> : <div className="empty-state">Genera un banner para ver la vista previa.</div>}
          <div className={styles.toolHistory}>
            <h3>Historial local</h3>
            <div className={styles.historyGrid}>
              {history.length ? history.map((item) => (
                <button className={styles.historyButton} key={item.id} type="button" onClick={() => setGeneratedSvg(item.svg)}>
                  <img src={svgDataUrl(item.svg)} alt={item.title} />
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
