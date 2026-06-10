"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Clock, Plus, Sparkles } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { PlanGateNotice, PlanPill, useSellerPlan } from "@/components/seller/seller-plan-gate";
import type { Json } from "@/lib/supabase/types";
import styles from "./seller-experience.module.css";

type ScheduledPublication = {
  id: string;
  title: string;
  type: string;
  notes: string;
  scheduleAt: string;
  status: string;
  createdAt: string;
};

function readLocalSchedules() {
  if (typeof window === "undefined") return [];

  try {
    return JSON.parse(window.localStorage.getItem("findmeScheduledPublications") || "[]") as ScheduledPublication[];
  } catch {
    return [];
  }
}

export function ScheduledPosts() {
  const { allowed } = useSellerPlan("local_pro");
  const [title, setTitle] = useState("Promocion de fin de semana");
  const [type, setType] = useState("campana");
  const [notes, setNotes] = useState("Reactivar publicacion con enfoque de entrega segura.");
  const [scheduleAt, setScheduleAt] = useState("");
  const [items, setItems] = useState<ScheduledPublication[]>(() => readLocalSchedules());
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadRemoteSchedules() {
      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user }
        } = await supabase.auth.getUser();

        if (!user) return;

        const { data } = await supabase
          .from("automatizaciones_publicacion")
          .select("id,tipo,configuracion,activa,proxima_ejecucion,creado_en")
          .eq("vendedor_id", user.id)
          .order("proxima_ejecucion", { ascending: true })
          .limit(20);

        if (!data?.length) return;

        const remoteItems = data.map((item) => {
          const config = (item.configuracion || {}) as { title?: string; notes?: string };
          return {
            id: item.id,
            title: config.title || "Publicacion programada",
            type: item.tipo,
            notes: config.notes || "",
            scheduleAt: item.proxima_ejecucion || "",
            status: item.activa ? "activa" : "pausada",
            createdAt: item.creado_en || new Date().toISOString()
          };
        });

        setItems(remoteItems);
      } catch (error) {
        console.warn("Programadas cargadas desde localStorage:", error);
      }
    }

    void loadRemoteSchedules();
  }, []);

  async function createSchedule() {
    if (!allowed) {
      setMessage("Mejora a Local Pro para programar publicaciones.");
      return;
    }

    if (!title.trim() || !scheduleAt) {
      setMessage("Agrega titulo y fecha para programar.");
      return;
    }

    const scheduled: ScheduledPublication = {
      id: crypto.randomUUID(),
      title: title.trim(),
      type,
      notes: notes.trim(),
      scheduleAt,
      status: "activa",
      createdAt: new Date().toISOString()
    };

    const nextItems = [scheduled, ...items].slice(0, 20);
    setItems(nextItems);
    window.localStorage.setItem("findmeScheduledPublications", JSON.stringify(nextItems));

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        const { data: publication } = await supabase
          .from("publicaciones_ia")
          .insert({
            vendedor_id: user.id,
            titulo: scheduled.title,
            descripcion: scheduled.notes,
            estado: "programada",
            origen: "programador",
            configuracion: { type: scheduled.type, scheduleAt: scheduled.scheduleAt } satisfies Json
          })
          .select("id")
          .maybeSingle();

        await supabase.from("automatizaciones_publicacion").insert({
          vendedor_id: user.id,
          publicacion_ia_id: publication?.id || null,
          tipo: scheduled.type,
          configuracion: { title: scheduled.title, notes: scheduled.notes } satisfies Json,
          activa: true,
          proxima_ejecucion: scheduled.scheduleAt
        });
      }
    } catch (error) {
      console.warn("Programacion guardada solo localmente:", error);
    }

    setMessage("Publicacion programada.");
    setTitle("");
    setNotes("");
    setScheduleAt("");
  }

  return (
    <section className={styles.sellerToolPage}>
      <header className="seller-page-header">
        <div>
          <span className="eyebrow"><CalendarClock size={16} /> Automatizacion</span>
          <h1>Publicaciones programadas</h1>
          <p>Agenda contenido y campanas para mantener activo tu negocio sin publicar manualmente cada vez.</p>
        </div>
        <PlanPill requiredPlan="local_pro" />
      </header>

      <PlanGateNotice featureName="Publicaciones programadas" requiredPlan="local_pro" />

      <div className={styles.scheduledLayout}>
        <form className={styles.toolPanel} onSubmit={(event) => { event.preventDefault(); void createSchedule(); }}>
          <h2 className={styles.panelTitle}><Plus size={19} /> Configurar publicacion</h2>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Titulo</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Tipo</span>
            <select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="campana">Campana</option>
              <option value="producto">Producto destacado</option>
              <option value="recordatorio">Recordatorio</option>
            </select>
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Fecha y hora</span>
            <input value={scheduleAt} onChange={(event) => setScheduleAt(event.target.value)} type="datetime-local" />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Notas</span>
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
          <button className="primary-action full" type="submit" disabled={!allowed}><CalendarClock size={18} /> Programar</button>
          {message ? <div className="inline-message">{message}</div> : null}
        </form>

        <section className={styles.scheduledListPanel}>
          <h2 className={styles.panelTitle}><Sparkles size={19} /> Programadas</h2>
          <div className={styles.scheduledList}>
            {items.length ? items.map((item) => (
              <article className={styles.scheduledCard} key={item.id}>
                <span className="status-pill"><Clock size={14} /> {item.status}</span>
                <strong>{item.title}</strong>
                <p>{item.notes || "Sin notas adicionales."}</p>
                <small>{item.type} · {item.scheduleAt ? new Date(item.scheduleAt).toLocaleString("es-MX") : "Sin fecha"}</small>
              </article>
            )) : <div className="empty-state">No hay publicaciones programadas.</div>}
          </div>
        </section>
      </div>
    </section>
  );
}
