import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { buyerOnlyRoutes, sellerOnlyRoutes } from "@/lib/routes";
import { normalizeAccountRole } from "@/lib/roles";
import type { Database } from "@/lib/supabase/types";

function matchesRoute(pathname: string, routes: string[]) {
  return routes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export default async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;
  const rawRoleCookie = request.cookies.get("findmeRole")?.value;
  const roleCookie = rawRoleCookie ? normalizeAccountRole(rawRoleCookie) : null;

  if (!matchesRoute(pathname, [...sellerOnlyRoutes, ...buyerOnlyRoutes])) {
    return response;
  }

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        }
      }
    }
  );

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    if (roleCookie !== "seller" && matchesRoute(pathname, sellerOnlyRoutes)) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    if (roleCookie === "seller" && matchesRoute(pathname, buyerOnlyRoutes)) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    return response;
  }

  const { data: profile } = await supabase
    .from("usuarios")
    .select("tipo_cuenta")
    .eq("id", user.id)
    .maybeSingle();

  const role = normalizeAccountRole(roleCookie || profile?.tipo_cuenta || user.user_metadata?.tipo_cuenta);

  if (role === "buyer" && matchesRoute(pathname, sellerOnlyRoutes)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (role === "seller" && matchesRoute(pathname, buyerOnlyRoutes)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/explorar-cerca/:path*",
    "/busqueda-avanzada/:path*",
    "/puntos-seguros/:path*",
    "/vendedor/:path*",
    "/configuracion/:path*"
  ]
};
