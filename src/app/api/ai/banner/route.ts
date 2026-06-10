import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeAccountRole } from "@/lib/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const bannerSchema = z.object({
  title: z.string().min(3),
  subtitle: z.string().optional().default(""),
  prompt: z.string().min(6),
  business: z.string().min(2),
  format: z.enum(["wide", "square", "story"]).default("wide"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2563eb")
});

const applySchema = z.object({
  bannerId: z.string().uuid().optional(),
  bannerUrl: z.string().url().optional()
}).refine((input) => input.bannerId || input.bannerUrl, {
  message: "Se requiere bannerId o bannerUrl."
});

type N8nBannerResponse = {
  success?: boolean;
  bannerUrl?: string;
  promptUsed?: string;
  provider?: string;
  generatedAt?: string;
  error?: string;
  details?: string;
  stage?: string;
};

function bannerWebhookError(response: Response, payload: N8nBannerResponse | null) {
  if (response.status === 401 || /unauthorized/i.test(payload?.error || "")) {
    return "n8n rechazo la solicitud: FINDME_WEBHOOK_SECRET no coincide con x-findme-secret.";
  }

  if (response.status === 404) {
    return "No se encontro el webhook de n8n. Revisa que el workflow este activo y que el path sea findme/banner-ai.";
  }

  if (payload?.error) {
    const stage = payload.stage ? ` (${payload.stage})` : "";
    const details = payload.details ? `: ${payload.details}` : "";
    return `n8n respondio${stage}: ${payload.error}${details}`;
  }

  return `n8n respondio HTTP ${response.status}. Revisa las credenciales de OpenAI/Gemini/Cloudinary en n8n.`;
}

async function getSellerContext() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "Inicia sesion como vendedor." }, { status: 401 }) };
  }

  const { data: profile } = await supabase
    .from("usuarios")
    .select("tipo_cuenta")
    .eq("id", user.id)
    .maybeSingle();

  if (normalizeAccountRole(profile?.tipo_cuenta || user.user_metadata?.tipo_cuenta) !== "seller") {
    return { error: NextResponse.json({ error: "Solo vendedores pueden usar Banner IA." }, { status: 403 }) };
  }

  const { data: local } = await supabase
    .from("negocios_locales")
    .select("id,nombre,banner_url")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  return { supabase, user, local };
}

export async function POST(request: Request) {
  try {
    const context = await getSellerContext();
    if (context.error) return context.error;

    const input = bannerSchema.parse(await request.json());
    const webhookUrl = process.env.N8N_BANNER_AI_WEBHOOK_URL;
    const secret = process.env.FINDME_WEBHOOK_SECRET;

    if (!webhookUrl || !secret) {
      return NextResponse.json({
        error: "Falta configurar N8N_BANNER_AI_WEBHOOK_URL o FINDME_WEBHOOK_SECRET."
      }, { status: 503 });
    }

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-findme-secret": secret
      },
      body: JSON.stringify({
        title: input.title,
        subtitle: input.subtitle,
        prompt: input.prompt,
        business: input.business,
        format: input.format,
        color: input.color,
        userId: context.user.id,
        businessId: context.local?.id || null
      })
    });

    const payload = await response.json().catch(() => null) as N8nBannerResponse | null;

    if (!response.ok || !payload?.success || !payload.bannerUrl) {
      const errorMessage = bannerWebhookError(response, payload);
      await context.supabase.from("banners_ia").insert({
        user_id: context.user.id,
        negocio_id: context.local?.id || null,
        titulo: input.title,
        subtitulo: input.subtitle || null,
        formato: input.format,
        color_principal: input.color,
        prompt: input.prompt,
        estado: "error",
        error: errorMessage
      });

      return NextResponse.json({ success: false, error: errorMessage }, { status: 502 });
    }

    const { data: banner, error } = await context.supabase
      .from("banners_ia")
      .insert({
        user_id: context.user.id,
        negocio_id: context.local?.id || null,
        titulo: input.title,
        subtitulo: input.subtitle || null,
        formato: input.format,
        color_principal: input.color,
        prompt: input.prompt,
        imagen_url: payload.bannerUrl,
        prompt_usado: payload.promptUsed || null,
        proveedor: payload.provider || "n8n",
        generado_en: payload.generatedAt || new Date().toISOString(),
        estado: "generado",
        metadata: {
          source: "n8n",
          workflow: "FindMe - Generador de Banners IA"
        }
      })
      .select("id")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    await context.supabase.from("anuncios_banners").insert({
      negocio_id: context.local?.id || null,
      titulo: input.title,
      subtitulo: input.subtitle || null,
      imagen_url: payload.bannerUrl,
      enlace_url: "/local",
      cta_text: "Ver local",
      estado: "borrador"
    });

    return NextResponse.json({
      success: true,
      bannerId: banner.id,
      bannerUrl: payload.bannerUrl,
      promptUsed: payload.promptUsed || input.prompt,
      provider: payload.provider || "n8n",
      generatedAt: payload.generatedAt || new Date().toISOString()
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo generar el banner";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await getSellerContext();
    if (context.error) return context.error;

    if (!context.local?.id) {
      return NextResponse.json({ error: "Primero crea o guarda tu local." }, { status: 400 });
    }

    const input = applySchema.parse(await request.json());
    let bannerUrl = input.bannerUrl || "";

    if (input.bannerId) {
      const { data: banner, error } = await context.supabase
        .from("banners_ia")
        .select("imagen_url")
        .eq("id", input.bannerId)
        .eq("user_id", context.user.id)
        .maybeSingle();

      if (error) throw error;
      bannerUrl = banner?.imagen_url || bannerUrl;
    }

    if (!bannerUrl) {
      return NextResponse.json({ error: "El banner no tiene URL publica." }, { status: 400 });
    }

    const { error: updateError } = await context.supabase
      .from("negocios_locales")
      .update({ banner_url: bannerUrl })
      .eq("id", context.local.id)
      .eq("user_id", context.user.id);

    if (updateError) throw updateError;

    if (input.bannerId) {
      await context.supabase
        .from("banners_ia")
        .update({ estado: "aplicado" })
        .eq("id", input.bannerId)
        .eq("user_id", context.user.id);
    }

    return NextResponse.json({ success: true, bannerUrl });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo aplicar el banner.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
