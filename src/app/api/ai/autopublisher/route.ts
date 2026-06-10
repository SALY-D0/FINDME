import { NextResponse } from "next/server";
import { z } from "zod";
import { generateAutoPublisherContent, type AutoPublisherInput } from "@/lib/integrations/auto-publisher";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeAccountRole } from "@/lib/roles";

const inputSchema = z.object({
  nombre: z.string().min(1),
  categoria: z.string().min(1),
  condicion: z.string().min(1),
  precio: z.coerce.number().default(0),
  stock: z.coerce.number().default(1),
  notas: z.string().default(""),
  ubicacion: z.string().default("Ciudad Lopez Mateos"),
  source: z.enum(["web", "whatsapp"]).default("web")
});

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Inicia sesion como vendedor para usar IA." }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("usuarios")
      .select("tipo_cuenta")
      .eq("id", user.id)
      .maybeSingle();

    if (normalizeAccountRole(profile?.tipo_cuenta || user.user_metadata?.tipo_cuenta) !== "seller") {
      return NextResponse.json({ error: "El Auto Publicador IA es exclusivo para vendedores." }, { status: 403 });
    }

    const contentType = request.headers.get("content-type") || "";
    let input: AutoPublisherInput;
    let imageCount = 0;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      input = inputSchema.parse({
        nombre: formData.get("nombre"),
        categoria: formData.get("categoria"),
        condicion: formData.get("condicion"),
        precio: formData.get("precio"),
        stock: formData.get("stock"),
        notas: formData.get("notas"),
        ubicacion: formData.get("ubicacion"),
        source: "web"
      });
      imageCount = formData.getAll("imagenes").filter((item) => item instanceof File).length;
    } else {
      input = inputSchema.parse(await request.json());
    }

    const result = await generateAutoPublisherContent(input, imageCount);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo generar contenido.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

