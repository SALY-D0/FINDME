import { NextResponse } from "next/server";

type NominatimAddress = {
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  city_district?: string;
  town?: string;
  city?: string;
  municipality?: string;
  county?: string;
  state?: string;
};

function buildLocationLabel(address: NominatimAddress = {}) {
  const colony = address.neighbourhood || address.suburb || address.quarter || address.city_district;
  const city = address.city || address.town || address.municipality || address.county;
  const state = address.state;
  const parts = [colony, city, state]
    .map((part) => part?.trim())
    .filter(Boolean);

  return [...new Set(parts)].slice(0, 2).join(", ") || "Ubicacion detectada";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const latitude = Number(searchParams.get("lat"));
  const longitude = Number(searchParams.get("lng"));

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return NextResponse.json({ error: "Coordenadas invalidas." }, { status: 400 });
  }

  try {
    const params = new URLSearchParams({
      format: "jsonv2",
      lat: String(latitude),
      lon: String(longitude),
      zoom: "18",
      addressdetails: "1",
      "accept-language": "es-MX,es"
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
      headers: {
        "User-Agent": "FindMe/1.0 location label resolver"
      },
      next: { revalidate: 86400 }
    });

    if (!response.ok) {
      return NextResponse.json({ label: "Ubicacion detectada" });
    }

    const payload = await response.json() as { address?: NominatimAddress };
    return NextResponse.json({ label: buildLocationLabel(payload.address) });
  } catch {
    return NextResponse.json({ label: "Ubicacion detectada" });
  }
}
