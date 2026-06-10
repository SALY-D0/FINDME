"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ImagePlus, LoaderCircle, MapPin, PackagePlus, ShieldCheck, Sparkles } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { ensureUserProfile } from "@/lib/auth";
import { fallbackProductImage } from "@/lib/products";

type ProductFormState = {
  title: string;
  category: string;
  condition: string;
  price: string;
  safePointId: string;
  description: string;
};

const safeDeliveryPoints = [
  {
    id: "plaza-san-mateo",
    name: "Plaza San Mateo",
    municipality: "Ciudad Lopez Mateos",
    reference: "Entrada principal con vigilancia",
    latitude: 19.5608,
    longitude: -99.2554
  },
  {
    id: "palacio-atizapan",
    name: "Palacio Municipal Atizapan",
    municipality: "Ciudad Lopez Mateos",
    reference: "Zona iluminada y concurrida",
    latitude: 19.5619,
    longitude: -99.2465
  },
  {
    id: "centro-urbano-izcalli",
    name: "Centro Urbano Izcalli",
    municipality: "Cuautitlan Izcalli",
    reference: "Area comercial recomendada",
    latitude: 19.6467,
    longitude: -99.2111
  }
];

const initialForm: ProductFormState = {
  title: "",
  category: "Tecnologia",
  condition: "Usado",
  price: "",
  safePointId: safeDeliveryPoints[0].id,
  description: ""
};

export function SellerProductPublisher() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [form, setForm] = useState<ProductFormState>(initialForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");
  const selectedSafePoint = safeDeliveryPoints.find((point) => point.id === form.safePointId) || safeDeliveryPoints[0];

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const storedDraft = JSON.parse(window.localStorage.getItem("findmeProductDraft") || "null") as Partial<ProductFormState> | null;
        if (storedDraft) {
          setForm((current) => ({
            ...current,
            ...storedDraft,
            safePointId: safeDeliveryPoints.some((point) => point.id === storedDraft.safePointId) ? String(storedDraft.safePointId) : current.safePointId
          }));
          setMessage("Borrador local recuperado.");
        }
      } catch {
        window.localStorage.removeItem("findmeProductDraft");
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  function updateForm(field: keyof ProductFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] || null;
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : "");
  }

  function saveDraft() {
    window.localStorage.setItem("findmeProductDraft", JSON.stringify({
      ...form,
      imageName: imageFile?.name || "",
      updatedAt: new Date().toISOString()
    }));
    setMessage("Borrador guardado localmente en este navegador.");
  }

  async function getCurrentSeller() {
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) return null;
    await ensureUserProfile(supabase, user, "seller");
    return user;
  }

  async function uploadImage(userId: string) {
    if (!imageFile) return null;

    const extension = imageFile.name.split(".").pop() || "jpg";
    const path = `${userId}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from("productos-imagenes").upload(path, imageFile, {
      cacheControl: "3600",
      upsert: false
    });

    if (error) throw error;

    const { data } = supabase.storage.from("productos-imagenes").getPublicUrl(path);
    return data.publicUrl;
  }

  async function publishProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.title.trim() || !form.price) {
      setMessage("Llena titulo y precio antes de publicar.");
      return;
    }

    setPublishing(true);
    setMessage("Publicando producto...");

    try {
      const user = await getCurrentSeller();
      if (!user) throw new Error("Necesitas iniciar sesion como vendedor.");

      const imageUrl = await uploadImage(user.id);
      const { error } = await supabase.from("productos").insert({
        vendedor_id: user.id,
        titulo: form.title.trim(),
        descripcion: form.description.trim(),
        precio: Number(form.price),
        categoria: form.category,
        condicion: form.condition,
        imagen_url: imageUrl || fallbackProductImage,
        estado: "disponible",
        municipio: selectedSafePoint.municipality,
        latitud: selectedSafePoint.latitude,
        longitud: selectedSafePoint.longitude
      });

      if (error) throw error;

      setForm(initialForm);
      setImageFile(null);
      setImagePreview("");
      window.localStorage.removeItem("findmeProductDraft");
      setMessage("Producto publicado correctamente. Ya aparece en Mis productos.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo publicar el producto.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="seller-products-page">
      <section className="seller-page-header">
        <div>
          <span className="eyebrow"><PackagePlus size={16} /> Vendedor</span>
          <h1>Subir producto</h1>
          <p>Crea una publicacion manual y elige un punto seguro para la entrega local.</p>
        </div>
        <div className="hero-actions">
          <Link className="secondary-action" href="/vendedor/productos"><ArrowLeft size={18} /> Mis productos</Link>
          <Link className="primary-action" href="/vendedor/autopublicador-ia"><Sparkles size={18} /> Usar IA</Link>
        </div>
      </section>

      <form className="product-form-card product-form-page" onSubmit={publishProduct}>
        <h2><PackagePlus size={20} /> Datos del producto</h2>
        <label>Titulo<input value={form.title} onChange={(event) => updateForm("title", event.target.value)} placeholder="Ej. Silla gamer ergonomica" required /></label>
        <div className="form-two">
          <label>Categoria<select value={form.category} onChange={(event) => updateForm("category", event.target.value)}><option>Tecnologia</option><option>Hogar</option><option>Herramientas</option><option>Ropa</option><option>Deportes</option><option>Otros</option></select></label>
          <label>Condicion<select value={form.condition} onChange={(event) => updateForm("condition", event.target.value)}><option>Nuevo</option><option>Usado</option><option>Seminuevo</option><option>Reacondicionado</option></select></label>
        </div>
        <div className="form-two">
          <label>Precio<input value={form.price} onChange={(event) => updateForm("price", event.target.value)} min="0" placeholder="0" type="number" required /></label>
          <label>Punto seguro<select value={form.safePointId} onChange={(event) => updateForm("safePointId", event.target.value)}>{safeDeliveryPoints.map((point) => <option key={point.id} value={point.id}>{point.name}</option>)}</select></label>
        </div>
        <div className="safe-point-preview">
          <ShieldCheck size={18} />
          <div>
            <strong>{selectedSafePoint.name}</strong>
            <span>{selectedSafePoint.reference}</span>
            <small><MapPin size={14} /> {selectedSafePoint.municipality}</small>
          </div>
        </div>
        <label>Descripcion<textarea value={form.description} onChange={(event) => updateForm("description", event.target.value)} placeholder="Describe estado, medidas, accesorios o condiciones de entrega." /></label>
        <label className="image-drop">
          <ImagePlus size={24} />
          <span>{imageFile ? imageFile.name : "Subir imagen principal"}</span>
          <small className="upload-hint">JPG, PNG o WebP. Usa una foto horizontal y bien iluminada.</small>
          <input accept="image/*" onChange={handleImage} type="file" />
        </label>
        {imagePreview ? (
          <div className="thumbs-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="form-image-preview" src={imagePreview} alt="Vista previa" />
            <span>1 foto seleccionada</span>
          </div>
        ) : null}
        <div className="product-form-actions">
          <button className="secondary-action" type="button" onClick={saveDraft}>Guardar borrador</button>
          <button className="auth-submit" type="submit" disabled={publishing}>
            {publishing ? <LoaderCircle className="spin" size={18} /> : <PackagePlus size={18} />}
            {publishing ? "Publicando..." : "Publicar anuncio"}
          </button>
        </div>
        {message ? <div className="inline-message">{message}</div> : null}
      </form>
    </div>
  );
}
