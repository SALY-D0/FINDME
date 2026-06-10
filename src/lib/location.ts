export type FindMeLocation = {
  label: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
};

export const defaultLocationLabel = "Centro, Atizapan de Zaragoza";
export const detectedLocationLabel = "Ubicacion detectada";

const genericLocationLabel = /^(mi ubicacion(?: actual| exacta)?|ubicacion manual|ubicacion detectada|gps\s+-?\d)/i;

export function createDetectedLocation(latitude: number, longitude: number, accuracy?: number, label = detectedLocationLabel): FindMeLocation {
  const roundedLatitude = Number(latitude.toFixed(6));
  const roundedLongitude = Number(longitude.toFixed(6));

  return {
    label,
    latitude: roundedLatitude,
    longitude: roundedLongitude,
    accuracy: Number.isFinite(accuracy) ? Math.round(Number(accuracy)) : undefined
  };
}

export function normalizeLocationLabel(location: Partial<FindMeLocation>, fallbackLabel = defaultLocationLabel) {
  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);

  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    const label = String(location.label || "").trim();
    return genericLocationLabel.test(label) || !label
      ? detectedLocationLabel
      : label;
  }

  return String(location.label || fallbackLabel).trim() || fallbackLabel;
}

export function normalizeFindMeLocation(location: Partial<FindMeLocation>, fallbackLabel = defaultLocationLabel): FindMeLocation {
  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);
  const hasCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude);

  return {
    label: normalizeLocationLabel(location, fallbackLabel),
    latitude: hasCoordinates ? latitude : undefined,
    longitude: hasCoordinates ? longitude : undefined,
    accuracy: Number.isFinite(location.accuracy) ? Number(location.accuracy) : undefined
  };
}

export async function resolveLocationLabel(latitude: number, longitude: number) {
  try {
    const params = new URLSearchParams({
      lat: String(latitude),
      lng: String(longitude)
    });
    const response = await fetch(`/api/location/reverse?${params.toString()}`);
    if (!response.ok) return detectedLocationLabel;
    const payload = await response.json() as { label?: string };
    return payload.label || detectedLocationLabel;
  } catch {
    return detectedLocationLabel;
  }
}
