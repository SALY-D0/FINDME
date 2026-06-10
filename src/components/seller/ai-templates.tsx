"use client";

import { useMemo, useState } from "react";
import { Bot, Copy, Sparkles } from "lucide-react";
import { PlanGateNotice, PlanPill, useSellerPlan } from "@/components/seller/seller-plan-gate";
import styles from "./seller-experience.module.css";

type Template = {
  id: string;
  name: string;
  goal: string;
  pattern: (input: { product: string; notes: string; tone: string }) => string;
};

const templates: Template[] = [
  {
    id: "promo",
    name: "Promocion directa",
    goal: "Convertir una oferta en texto corto para publicar.",
    pattern: ({ product, notes, tone }) => `Tenemos ${product} disponible en FindMe. ${notes || "Entrega local en punto seguro."} Tono ${tone}: claro, cercano y listo para compradores de la zona.`
  },
  {
    id: "confianza",
    name: "Confianza local",
    goal: "Resaltar seguridad, estado y entrega.",
    pattern: ({ product, notes }) => `${product} listo para entrega local. ${notes || "Puedes revisar detalles antes de comprar."} Coordinamos por chat y recomendamos punto seguro FindMe.`
  },
  {
    id: "urgencia",
    name: "Ultimas piezas",
    goal: "Crear una publicacion con urgencia moderada.",
    pattern: ({ product, notes }) => `Ultimas piezas de ${product}. ${notes || "Pregunta disponibilidad por chat."} Ideal si buscas resolver hoy sin salir de tu zona.`
  },
  {
    id: "negocio",
    name: "Local verificado",
    goal: "Hablar como negocio local.",
    pattern: ({ product, notes }) => `En nuestro local tenemos ${product}. ${notes || "Atendemos dudas por FindMe y contamos con entrega segura."} Gracias por comprar cerca de tu comunidad.`
  }
];

export function AiTemplates() {
  const { allowed } = useSellerPlan("local_pro");
  const [selectedTemplate, setSelectedTemplate] = useState(templates[0].id);
  const [product, setProduct] = useState("Taladro inalambrico 20V");
  const [notes, setNotes] = useState("Incluye cargador, garantia de 30 dias y entrega en Plaza San Mateo.");
  const [tone, setTone] = useState("amable");
  const [output, setOutput] = useState("");
  const [message, setMessage] = useState("");

  const template = useMemo(
    () => templates.find((item) => item.id === selectedTemplate) || templates[0],
    [selectedTemplate]
  );

  function generateText() {
    if (!allowed) {
      setMessage("Mejora a Local Pro para usar plantillas IA.");
      return;
    }

    const generated = template.pattern({ product: product.trim() || "Producto local", notes: notes.trim(), tone });
    setOutput(generated);
    setMessage("Texto generado.");
  }

  async function copyText() {
    const text = output || template.pattern({ product: product.trim() || "Producto local", notes: notes.trim(), tone });
    if (!allowed) {
      setMessage("Mejora a Local Pro para copiar plantillas IA.");
      return;
    }

    setOutput(text);
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Texto copiado.");
    } catch {
      setMessage("Texto generado. Puedes seleccionarlo manualmente.");
    }
  }

  return (
    <section className={styles.sellerToolPage}>
      <header className="seller-page-header">
        <div>
          <span className="eyebrow"><Bot size={16} /> IA vendedor</span>
          <h1>Plantillas IA</h1>
          <p>Genera textos comerciales reutilizables por categoria, tono y objetivo de venta.</p>
        </div>
        <PlanPill requiredPlan="local_pro" />
      </header>

      <PlanGateNotice featureName="Plantillas IA" requiredPlan="local_pro" />

      <div className={styles.toolWorkbench}>
        <section className={styles.templateListPanel}>
          <h2 className={styles.panelTitle}>Biblioteca</h2>
          <div className={styles.templateGrid}>
            {templates.map((item) => (
              <button className={`${styles.templateOption} ${item.id === selectedTemplate ? styles.active : ""}`} key={item.id} type="button" onClick={() => setSelectedTemplate(item.id)}>
                <strong>{item.name}</strong>
                <span>{item.goal}</span>
              </button>
            ))}
          </div>
        </section>

        <form className={styles.toolPanel} onSubmit={(event) => { event.preventDefault(); generateText(); }}>
          <h2 className={styles.panelTitle}><Sparkles size={19} /> Generar texto</h2>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Producto o servicio</span>
            <input value={product} onChange={(event) => setProduct(event.target.value)} />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Notas clave</span>
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Tono</span>
            <select value={tone} onChange={(event) => setTone(event.target.value)}>
              <option value="amable">Amable</option>
              <option value="urgente">Urgente</option>
              <option value="profesional">Profesional</option>
              <option value="barrio">Cercano de barrio</option>
            </select>
          </label>
          <button className="primary-action full" type="submit" disabled={!allowed}><Sparkles size={18} /> Generar texto</button>
          <button className="secondary-action full" type="button" onClick={copyText} disabled={!allowed}><Copy size={18} /> Copiar</button>
          {message ? <div className="inline-message">{message}</div> : null}
        </form>

        <section className={styles.previewPanel}>
          <h2 className={styles.panelTitle}>Salida editable</h2>
          <textarea className={styles.templateOutput} value={output} onChange={(event) => setOutput(event.target.value)} placeholder="Aqui aparecera tu texto generado." />
        </section>
      </div>
    </section>
  );
}
