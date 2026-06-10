"use client";

/* eslint-disable @next/next/no-img-element */
import { ChangeEvent, DragEvent, useMemo, useState } from "react";
import {
  Bot,
  CalendarClock,
  CheckCircle2,
  ImagePlus,
  Link as LinkIcon,
  MapPin,
  PackagePlus,
  RefreshCw,
  Send,
  Sparkles,
  Store,
  Trash2,
  WandSparkles
} from "lucide-react";

type GeneratedContent = {
  titulo: string;
  descripcion: string;
  categoria: string;
  condicion: string;
  precio_sugerido: number;
  caracteristicas: string[];
  etiquetas: string[];
  estado?: string;
  promocion: string;
};

type UploadedPreview = {
  id: string;
  url: string;
  file: File;
};

type StepStatus = "idle" | "generating" | "review" | "publishing";

const categories = ["Herramientas", "Tecnologia", "Hogar", "Ropa", "Deportes", "Belleza", "Automotriz", "Mascotas", "Otros"];

const sellerBusinesses = [
  { id: "profile", name: "Publicar desde mi perfil", municipality: "Ciudad Lopez Mateos" },
  { id: "tlapaleria", name: "Tlapaleria Central Lopez", municipality: "Ciudad Lopez Mateos" },
  { id: "techzone", name: "TechZone Izcalli", municipality: "Cuautitlan Izcalli" }
];

const initialGenerated: GeneratedContent = {
  titulo: "Taladro inalambrico 20V para entrega local",
  descripcion:
    "Producto listo para entrega en zona local, con descripcion optimizada para compradores cercanos y enfoque en confianza, estado y uso recomendado.",
  categoria: "Herramientas",
  condicion: "Nuevo",
  precio_sugerido: 1499,
  caracteristicas: ["Entrega en punto seguro", "Ideal para uso domestico o negocio", "Publicacion optimizada por IA"],
  etiquetas: ["findme", "local", "entrega segura"],
  promocion: "Publicalo en carrusel PRO durante 48 horas para captar compradores cercanos."
};

function sanitizeTag(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function AutoPublisher() {
  const [files, setFiles] = useState<UploadedPreview[]>([]);
  const [productLink, setProductLink] = useState("");
  const [name, setName] = useState("Taladro inalambrico 20V");
  const [category, setCategory] = useState("Herramientas");
  const [condition, setCondition] = useState("Nuevo");
  const [price, setPrice] = useState("1350");
  const [stock, setStock] = useState("4");
  const [municipality, setMunicipality] = useState("Ciudad Lopez Mateos");
  const [businessId, setBusinessId] = useState("profile");
  const [notes, setNotes] = useState("Incluye cargador, caja y bateria. Entrega en Lopez Mateos.");
  const [generated, setGenerated] = useState<GeneratedContent>(initialGenerated);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [provider, setProvider] = useState<"openai" | "gemini" | "n8n" | "fallback">("fallback");
  const [scheduleAt, setScheduleAt] = useState("");
  const [publishStore, setPublishStore] = useState(true);
  const [publishFindMe, setPublishFindMe] = useState(true);
  const [promotePro, setPromotePro] = useState(false);
  const [toast, setToast] = useState("");
  const [stepStatus, setStepStatus] = useState<StepStatus>("idle");

  const selectedBusiness = useMemo(
    () => sellerBusinesses.find((business) => business.id === businessId) || sellerBusinesses[0],
    [businessId]
  );

  const previewImage = useMemo(
    () => files[0]?.url || productLink || "https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?auto=format&fit=crop&w=900&q=80",
    [files, productLink]
  );

  const activeStep = stepStatus === "publishing" ? 4 : stepStatus === "review" ? 3 : stepStatus === "generating" ? 2 : 1;

  function handleFiles(fileList: FileList | null) {
    if (!fileList) return;

    const nextFiles = Array.from(fileList)
      .filter((file) => {
        if (!file.type.startsWith("image/")) {
          showToast(`${file.name} no es una imagen valida.`);
          return false;
        }

        if (file.size > 7 * 1024 * 1024) {
          showToast(`${file.name} supera 7MB.`);
          return false;
        }

        return true;
      })
      .slice(0, 8)
      .map((file) => ({
        id: crypto.randomUUID(),
        url: URL.createObjectURL(file),
        file
      }));

    setFiles((current) => [...current, ...nextFiles].slice(0, 8));
    if (nextFiles.length) showToast(`${nextFiles.length} imagen(es) agregada(s).`);
  }

  function removeFile(id: string) {
    setFiles((current) => {
      const removed = current.find((file) => file.id === id);
      if (removed) URL.revokeObjectURL(removed.url);
      return current.filter((file) => file.id !== id);
    });
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    handleFiles(event.dataTransfer.files);
  }

  function simulateAIContent(tone: "standard" | "premium" = "standard") {
    const parsedPrice = Number(price) || 0;
    const multiplier = condition === "Nuevo" ? 1.06 : condition === "Seminuevo" ? 0.96 : condition === "Usado" ? 0.9 : 0.98;
    const baseName = name.trim() || "Producto local";
    const premiumCopy = tone === "premium"
      ? "con una presentacion cuidada para compradores que buscan calidad y confianza"
      : "ideal para compradores cercanos que quieren resolver rapido y con trato local";

    return {
      titulo: `${baseName} ${condition} | Entrega local FindMe!`,
      descripcion:
        `${baseName} en condicion ${condition.toLowerCase()}, ${premiumCopy}. ${notes.trim() || "Disponible para entrega coordinada."} ` +
        "Publicacion optimizada para destacar disponibilidad, claridad y confianza en la zona.",
      categoria: category,
      condicion: condition,
      precio_sugerido: Math.max(1, Math.round(parsedPrice * multiplier)),
      caracteristicas: [
        `${stock || "1"} pieza(s) disponibles`,
        `Categoria sugerida: ${category}`,
        `Zona: ${municipality || selectedBusiness.municipality}`,
        "Entrega local disponible"
      ],
      etiquetas: [sanitizeTag(baseName), sanitizeTag(category), condition.toLowerCase(), "findme local"].filter(Boolean),
      estado: "disponible",
      promocion: parsedPrice >= 1000
        ? "Promocionar en carrusel PRO por 7 dias puede aumentar vistas y mensajes."
        : "Publicacion organica recomendada; agrega una foto clara como portada."
    };
  }

  async function generateAIContent(tone: "standard" | "premium" = "standard") {
    if (!name.trim() || !category || !condition || !price) {
      showToast("Agrega nombre, categoria, condicion y precio base.");
      return;
    }

    setIsGenerating(true);
    setStepStatus("generating");

    try {
      const formData = new FormData();
      formData.set("nombre", name);
      formData.set("categoria", category);
      formData.set("condicion", condition);
      formData.set("precio", price);
      formData.set("stock", stock);
      formData.set("notas", notes);
      formData.set("ubicacion", municipality || selectedBusiness.municipality);
      formData.set("enlace", productLink);
      formData.set("negocio", selectedBusiness.name);
      files.forEach((item) => formData.append("imagenes", item.file));

      const response = await fetch("/api/ai/autopublisher", {
        method: "POST",
        body: formData
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error || "No se pudo conectar con IA.");
      }

      const payload = await response.json();
      setGenerated({
        ...payload.generated,
        promocion: payload.generated.promocion || payload.generated.recomendacion_promocion || simulateAIContent(tone).promocion
      });
      setProvider(payload.provider || "fallback");
      setPromotePro(Number(payload.generated?.precio_sugerido || 0) >= 1000);
      showToast(payload.provider === "fallback"
        ? "IA no configurada: use contenido fallback server-side."
        : `Contenido generado via ${payload.provider}.`);
    } catch (error) {
      const fallback = simulateAIContent(tone);
      setGenerated(fallback);
      setProvider("fallback");
      setPromotePro(fallback.precio_sugerido >= 1000);
      showToast(error instanceof Error ? error.message : "Use generacion fallback local.");
    } finally {
      setIsGenerating(false);
      setStepStatus("review");
    }
  }

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }

  function updateGenerated<Field extends keyof GeneratedContent>(field: Field, value: GeneratedContent[Field]) {
    setGenerated((current) => ({ ...current, [field]: value }));
  }

  async function publishNow() {
    setIsPublishing(true);
    setStepStatus("publishing");

    try {
      const formData = new FormData();
      formData.set("generated", JSON.stringify(generated));
      formData.set("input", JSON.stringify({
        municipio: municipality || selectedBusiness.municipality,
        latitud: 19.5585,
        longitud: -99.2616,
        publicar_en_tienda: publishStore,
        publicar_en_findme: publishFindMe,
        promocionar_pro: promotePro
      }));
      if (files[0]) {
        formData.set("imagen", files[0].file);
      }

      const response = await fetch("/api/ai/publish", {
        method: "POST",
        body: formData
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(payload?.error || "No se pudo publicar.");
      }

      showToast(`Producto publicado en Supabase: ${payload.productId}`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo publicar.");
    } finally {
      setIsPublishing(false);
      setStepStatus("review");
    }
  }

  function schedulePublication() {
    if (!scheduleAt) {
      showToast("Elige fecha y hora para programar.");
      return;
    }

    const scheduled = {
      id: crypto.randomUUID(),
      scheduleAt,
      generated,
      input: {
        name,
        category,
        condition,
        price,
        stock,
        municipality,
        business: selectedBusiness.name,
        publishStore,
        publishFindMe,
        promotePro
      }
    };

    const current = JSON.parse(window.localStorage.getItem("findmeScheduledPublications") || "[]") as unknown[];
    window.localStorage.setItem("findmeScheduledPublications", JSON.stringify([scheduled, ...current].slice(0, 20)));
    showToast("Publicacion programada en modo demo.");
  }

  return (
    <section className="auto-publisher-page">
      <div className="auto-hero">
        <div>
          <span className="eyebrow"><Sparkles size={16} /> Vendedor PRO</span>
          <h1>Auto Publicador IA</h1>
          <p>Sube fotos, un enlace o notas rapidas; revisa el contenido editable y publica o programa desde el mismo flujo.</p>
        </div>
        <div className="auto-flow" aria-label="Progreso de publicacion">
          {["Datos", "IA", "Revision", "Publicar"].map((step, index) => (
            <span className={index + 1 <= activeStep ? "active" : ""} key={step}><b>{index + 1}</b>{step}</span>
          ))}
        </div>
      </div>

      <div className="auto-grid">
        <article className="auto-panel">
          <h2><ImagePlus size={19} /> Entrada</h2>
          <label
            className="dropzone"
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
          >
            <ImagePlus size={28} />
            <strong>Sube imagenes del producto</strong>
            <span>Arrastra hasta 8 fotos o haz clic para elegir. Maximo 7MB por imagen.</span>
            <input type="file" accept="image/*" multiple onChange={(event: ChangeEvent<HTMLInputElement>) => handleFiles(event.target.files)} />
          </label>
          <div className="upload-strip">
            {files.length ? files.map((file, index) => (
              <div className="upload-thumb" key={file.id}>
                <img src={file.url} alt={index === 0 ? "Portada del producto" : "Imagen del producto"} />
                {index === 0 ? <span>Portada</span> : null}
                <button type="button" onClick={() => removeFile(file.id)} aria-label="Quitar imagen"><Trash2 size={13} /></button>
              </div>
            )) : <span>Sin imagenes cargadas</span>}
          </div>
          <div className="form-stack">
            <label><span><LinkIcon size={14} /> Enlace del producto</span><input value={productLink} onChange={(event) => setProductLink(event.target.value)} placeholder="https://..." type="url" /></label>
            <label><span>Nombre basico</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Taladro inalambrico Truper" /></label>
            <div className="form-two">
              <label><span>Categoria</span><select value={category} onChange={(event) => setCategory(event.target.value)}>
                {categories.map((item) => <option key={item}>{item}</option>)}
              </select></label>
              <label><span>Condicion</span><select value={condition} onChange={(event) => setCondition(event.target.value)}>
                {["Nuevo", "Usado", "Seminuevo", "Reacondicionado"].map((item) => <option key={item}>{item}</option>)}
              </select></label>
            </div>
            <div className="form-two">
              <label><span>Precio base</span><input value={price} onChange={(event) => setPrice(event.target.value)} placeholder="0" type="number" min="0" /></label>
              <label><span>Stock</span><input value={stock} onChange={(event) => setStock(event.target.value)} placeholder="1" type="number" min="1" /></label>
            </div>
            <label><span><MapPin size={14} /> Municipio / ubicacion</span><input value={municipality} onChange={(event) => setMunicipality(event.target.value)} placeholder="Ciudad Lopez Mateos" /></label>
            <label><span><Store size={14} /> Negocio asociado</span><select value={businessId} onChange={(event) => setBusinessId(event.target.value)}>
              {sellerBusinesses.map((business) => <option value={business.id} key={business.id}>{business.name}</option>)}
            </select></label>
            <label><span>Notas rapidas</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Ej. Incluye cargador, caja original, entrega en Atizapan." /></label>
          </div>
          <button className="primary-action full" type="button" onClick={() => generateAIContent("standard")} disabled={isGenerating}>
            {isGenerating ? <RefreshCw size={18} className="spin-icon" /> : <WandSparkles size={18} />}
            Generar contenido con IA
          </button>
        </article>

        <article className="auto-panel">
          <h2><Bot size={19} /> Resultado IA</h2>
          <div className="integration-status">
            <span>Proveedor activo</span>
            <strong>{provider}</strong>
          </div>
          <div className="form-stack generated-editor">
            <label><span>Titulo generado</span><input value={generated.titulo} onChange={(event) => updateGenerated("titulo", event.target.value)} /></label>
            <label><span>Descripcion comercial</span><textarea value={generated.descripcion} onChange={(event) => updateGenerated("descripcion", event.target.value)} /></label>
            <div className="form-two">
              <label><span>Categoria sugerida</span><input value={generated.categoria} onChange={(event) => updateGenerated("categoria", event.target.value)} /></label>
              <label><span>Precio sugerido</span><input value={generated.precio_sugerido} onChange={(event) => updateGenerated("precio_sugerido", Number(event.target.value || 0))} type="number" min="0" /></label>
            </div>
          </div>
          <div className="generated-block">
            <span>Caracteristicas</span>
            <div className="tag-list feature-tags">
              {generated.caracteristicas.map((item) => <span key={item}>{item}</span>)}
            </div>
          </div>
          <div className="generated-block">
            <span>Etiquetas</span>
            <div className="tag-list compact">
              {generated.etiquetas.map((tag) => <span key={tag}>#{tag}</span>)}
            </div>
          </div>
          <button className="secondary-action full" type="button" onClick={() => generateAIContent("standard")} disabled={isGenerating}><RefreshCw size={18} /> Regenerar</button>
          <button className="secondary-action full" type="button" onClick={() => generateAIContent("premium")} disabled={isGenerating}>
            <Sparkles size={18} /> Editar con IA
          </button>
        </article>

        <article className="auto-panel">
          <h2><PackagePlus size={19} /> Vista previa</h2>
          <div className="final-product-card">
            <img src={previewImage} alt="Producto final" />
            <div>
              <span className="status-pill"><CheckCircle2 size={14} /> Disponible</span>
              <h3>{generated.titulo}</h3>
              <strong>${generated.precio_sugerido.toLocaleString("es-MX")}</strong>
              <p>{generated.descripcion.slice(0, 150)}{generated.descripcion.length > 150 ? "..." : ""}</p>
              <small>FindMe Local · {municipality || selectedBusiness.municipality} · {generated.categoria}</small>
            </div>
          </div>
          <div className="publish-options">
            <label><input type="checkbox" checked={publishStore} onChange={(event) => setPublishStore(event.target.checked)} /> Publicar en mi tienda</label>
            <label><input type="checkbox" checked={publishFindMe} onChange={(event) => setPublishFindMe(event.target.checked)} /> Publicar en FindMe!</label>
            <label><input type="checkbox" checked={promotePro} onChange={(event) => setPromotePro(event.target.checked)} /> Promocionar en carrusel PRO</label>
          </div>
          <div className="generated-block">
            <span>Recomendacion</span>
            <p>{generated.promocion}</p>
          </div>
          <div className="schedule-box">
            <label className="schedule-field">
              <span>Programar publicacion</span>
              <input value={scheduleAt} onChange={(event) => setScheduleAt(event.target.value)} type="datetime-local" />
            </label>
          </div>
          <button className="primary-action full" type="button" onClick={publishNow} disabled={isPublishing}>
            {isPublishing ? <RefreshCw size={18} className="spin-icon" /> : <Send size={18} />}
            Publicar ahora
          </button>
          <button className="secondary-action full" type="button" onClick={schedulePublication}><CalendarClock size={18} /> Programar publicacion</button>
        </article>
      </div>
      {toast ? <div className="floating-toast">{toast}</div> : null}
    </section>
  );
}
