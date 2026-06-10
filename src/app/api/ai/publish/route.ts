import { NextResponse } from "next/server";
import { z } from "zod";
import { autoPublisherGeneratedSchema } from "@/lib/integrations/auto-publisher";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeAccountRole } from "@/lib/roles";
import { fallbackProductImage } from "@/lib/products";

const publishSchema = z.object({
  generated: autoPublisherGeneratedSchema,
  input: z.object({
    municipio: z.string().optional(),
    latitud: z.number().nullable().optional(),
    longitud: z.number().nullable().optional()
  }).default({})
});

async function parsePublishPayload(request: Request) {
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const generated = JSON.parse(String(formData.get("generated") || "{}"));
    const input = JSON.parse(String(formData.get("input") || "{}"));
    const image = formData.get("imagen");

    return {
      payload: publishSchema.parse({ generated, input }),
      image: image instanceof File && image.size > 0 ? image : null
    };
  }

  return {
    payload: publishSchema.parse(await request.json()),
    image: null
  };
}

async function uploadProductImage(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, userId: string, image: File | null) {
  if (!image) return null;

  const extension = image.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${userId}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("productos-imagenes").upload(path, image, {
    cacheControl: "3600",
    upsert: false,
    contentType: image.type || "image/jpeg"
  });

  if (error) throw error;

  const { data } = supabase.storage.from("productos-imagenes").getPublicUrl(path);
  return data.publicUrl;
}

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Inicia sesion como vendedor para publicar." }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("usuarios")
      .select("tipo_cuenta")
      .eq("id", user.id)
      .maybeSingle();

    if (normalizeAccountRole(profile?.tipo_cuenta || user.user_metadata?.tipo_cuenta) !== "seller") {
      return NextResponse.json({ error: "Solo vendedores pueden publicar productos." }, { status: 403 });
    }

    const { payload, image } = await parsePublishPayload(request);
    const imageUrl = await uploadProductImage(supabase, user.id, image);
    const { data, error } = await supabase
      .from("productos")
      .insert({
        vendedor_id: user.id,
        titulo: payload.generated.titulo,
        descripcion: payload.generated.descripcion,
        precio: payload.generated.precio_sugerido,
        categoria: payload.generated.categoria,
        condicion: payload.generated.condicion,
        imagen_url: imageUrl || fallbackProductImage,
        estado: payload.generated.estado,
        municipio: payload.input.municipio || "Ciudad Lopez Mateos",
        latitud: payload.input.latitud ?? null,
        longitud: payload.input.longitud ?? null
      })
      .select("id")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, productId: data.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo publicar.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
