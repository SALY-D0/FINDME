export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<T, I = Partial<T>, U = Partial<I>> = {
  Row: T;
  Insert: I;
  Update: U;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      usuarios: Table<{
        id: string;
        nombre_completo: string | null;
        email: string | null;
        avatar_url: string | null;
        calificacion: number | null;
        username: string | null;
        descripcion: string | null;
        tipo_cuenta: string | null;
        telefono: string | null;
      }, {
        id: string;
        nombre_completo?: string | null;
        email?: string | null;
        avatar_url?: string | null;
        calificacion?: number | null;
        username?: string | null;
        descripcion?: string | null;
        tipo_cuenta?: string | null;
        telefono?: string | null;
      }>;
      productos: Table<{
        id: string;
        vendedor_id: string | null;
        negocio_id: string | null;
        negocio_ubicacion_id: string | null;
        titulo: string | null;
        descripcion: string | null;
        precio: number | null;
        categoria: string | null;
        condicion: string | null;
        imagen_url: string | null;
        latitud: number | null;
        longitud: number | null;
        estado: string | null;
        municipio: string | null;
        creado_en: string | null;
      }, {
        vendedor_id?: string | null;
        negocio_id?: string | null;
        negocio_ubicacion_id?: string | null;
        titulo?: string | null;
        descripcion?: string | null;
        precio?: number | null;
        categoria?: string | null;
        condicion?: string | null;
        imagen_url?: string | null;
        latitud?: number | null;
        longitud?: number | null;
        estado?: string | null;
        municipio?: string | null;
      }>;
      negocios_locales: Table<{
        id: string;
        user_id: string | null;
        nombre: string | null;
        slug: string | null;
        descripcion: string | null;
        categoria: string | null;
        telefono: string | null;
        logo_url: string | null;
        banner_url: string | null;
        municipio: string | null;
        direccion: string | null;
        horario: string | null;
        verificado: boolean | null;
        calificacion: number | null;
        estado: string | null;
        creado_en: string | null;
      }, {
        id?: string;
        user_id?: string | null;
        nombre?: string | null;
        slug?: string | null;
        descripcion?: string | null;
        categoria?: string | null;
        telefono?: string | null;
        logo_url?: string | null;
        banner_url?: string | null;
        municipio?: string | null;
        direccion?: string | null;
        horario?: string | null;
        verificado?: boolean | null;
        calificacion?: number | null;
        estado?: string | null;
      }>;
      negocio_ubicaciones: Table<{
        id: string;
        negocio_id: string | null;
        nombre_sucursal: string | null;
        direccion: string | null;
        referencia: string | null;
        latitud: number | null;
        longitud: number | null;
        estado: string | null;
      }, {
        id?: string;
        negocio_id?: string | null;
        nombre_sucursal?: string | null;
        direccion?: string | null;
        referencia?: string | null;
        latitud?: number | null;
        longitud?: number | null;
        estado?: string | null;
      }>;
      planes_suscripcion: Table<{
        id: string;
        codigo: string;
        nombre: string;
        descripcion: string | null;
        precio_mensual: number | null;
        limite_productos: number | null;
        incluye_autopublicador: boolean | null;
        incluye_carrusel_pro: boolean | null;
        incluye_metricas: boolean | null;
        caracteristicas: Json | null;
        orden: number | null;
        activo: boolean | null;
      }, {
        id?: string;
        codigo: string;
        nombre: string;
        descripcion?: string | null;
        precio_mensual?: number | null;
        limite_productos?: number | null;
        incluye_autopublicador?: boolean | null;
        incluye_carrusel_pro?: boolean | null;
        incluye_metricas?: boolean | null;
        caracteristicas?: Json | null;
        orden?: number | null;
        activo?: boolean | null;
      }>;
      suscripciones_usuario: Table<{
        id: string;
        user_id: string;
        plan_id: string | null;
        codigo_plan: string;
        estado: string;
        inicio: string | null;
        fin: string | null;
        renueva_en: string | null;
        creado_en: string | null;
      }, {
        id?: string;
        user_id: string;
        plan_id?: string | null;
        codigo_plan: string;
        estado?: string;
        inicio?: string | null;
        fin?: string | null;
        renueva_en?: string | null;
      }>;
      solicitudes_mejora_suscripcion: Table<{
        id: string;
        user_id: string;
        plan_actual_id: string | null;
        plan_objetivo_id: string | null;
        plan_actual_codigo: string | null;
        plan_objetivo_codigo: string;
        extras: Json | null;
        mensaje: string | null;
        estado: string;
        creado_en: string | null;
      }, {
        id?: string;
        user_id: string;
        plan_actual_id?: string | null;
        plan_objetivo_id?: string | null;
        plan_actual_codigo?: string | null;
        plan_objetivo_codigo: string;
        extras?: Json | null;
        mensaje?: string | null;
        estado?: string;
      }>;
      publicaciones_ia: Table<{
        id: string;
        vendedor_id: string;
        producto_id: string | null;
        negocio_id: string | null;
        titulo: string | null;
        descripcion: string | null;
        categoria: string | null;
        precio_sugerido: number | null;
        estado: string | null;
        origen: string | null;
        configuracion: Json | null;
        creado_en: string | null;
      }, {
        id?: string;
        vendedor_id: string;
        producto_id?: string | null;
        negocio_id?: string | null;
        titulo?: string | null;
        descripcion?: string | null;
        categoria?: string | null;
        precio_sugerido?: number | null;
        estado?: string | null;
        origen?: string | null;
        configuracion?: Json | null;
      }>;
      automatizaciones_publicacion: Table<{
        id: string;
        vendedor_id: string;
        publicacion_ia_id: string | null;
        tipo: string;
        configuracion: Json | null;
        activa: boolean | null;
        proxima_ejecucion: string | null;
        creado_en: string | null;
      }, {
        id?: string;
        vendedor_id: string;
        publicacion_ia_id?: string | null;
        tipo: string;
        configuracion?: Json | null;
        activa?: boolean | null;
        proxima_ejecucion?: string | null;
      }>;
      banners_ia: Table<{
        id: string;
        user_id: string;
        negocio_id: string | null;
        titulo: string;
        subtitulo: string | null;
        formato: string | null;
        color_principal: string | null;
        prompt: string | null;
        imagen_svg: string | null;
        estado: string | null;
        creado_en: string | null;
      }, {
        id?: string;
        user_id: string;
        negocio_id?: string | null;
        titulo: string;
        subtitulo?: string | null;
        formato?: string | null;
        color_principal?: string | null;
        prompt?: string | null;
        imagen_svg?: string | null;
        estado?: string | null;
      }>;
      anuncios_banners: Table<{
        id: string;
        negocio_id: string | null;
        titulo: string;
        subtitulo: string | null;
        imagen_url: string | null;
        enlace_url: string | null;
        cta_text: string | null;
        estado: string | null;
        creado_en: string | null;
      }, {
        id?: string;
        negocio_id?: string | null;
        titulo: string;
        subtitulo?: string | null;
        imagen_url?: string | null;
        enlace_url?: string | null;
        cta_text?: string | null;
        estado?: string | null;
      }>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
