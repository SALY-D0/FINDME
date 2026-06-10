"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Clock, LocateFixed, MapPin, ShieldCheck, Video } from "lucide-react";

type VerifiedPoint = {
  id: string;
  name: string;
  area: string;
  description: string;
  level: string;
  schedule: string;
  image: string;
  latitude: number;
  longitude: number;
};

type LatLng = {
  latitude: number;
  longitude: number;
};

const tileSize = 256;
const minZoom = 11;
const maxZoom = 16;
const defaultCenter = { latitude: 19.6472, longitude: -99.2162 };

const verifiedPoints: VerifiedPoint[] = [
  {
    id: "luna-parc",
    name: "Centro Comercial Luna Parc",
    area: "Cuautitlan Izcalli",
    description: "Zona con alto flujo peatonal, seguridad privada 24/7 y camaras del C4. Ideal para articulos de tecnologia.",
    level: "Excelente - Monitoreo C4",
    schedule: "09:00 AM - 07:00 PM",
    image: "https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?w=900",
    latitude: 19.6458,
    longitude: -99.2096
  },
  {
    id: "plaza-san-miguel",
    name: "Plaza San Miguel",
    area: "Cuautitlan Izcalli",
    description: "Plaza centrica con gran visibilidad. Amplio estacionamiento ideal para entrega de articulos voluminosos o deportivos.",
    level: "Alta - Seguridad Privada",
    schedule: "10:00 AM - 08:00 PM",
    image: "https://images.unsplash.com/photo-1489991506523-6aebc4c8ca9a?w=900",
    latitude: 19.6561,
    longitude: -99.2292
  },
  {
    id: "multiplaza-izcalli",
    name: "Multiplaza Izcalli",
    area: "Cuautitlan Izcalli",
    description: "Entorno comercial iluminado y rodeado de vialidades principales. Camaras estatales en el perimetro.",
    level: "Alta - Monitoreo C5",
    schedule: "09:00 AM - 06:30 PM",
    image: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=900",
    latitude: 19.6504,
    longitude: -99.2019
  },
  {
    id: "parque-esculturas",
    name: "Parque de las Esculturas",
    area: "Cuautitlan Izcalli",
    description: "Entorno familiar y tranquilo, perfecto para entregas rapidas de moda o accesorios.",
    level: "Media-Alta - Modulo Policial",
    schedule: "08:00 AM - 05:00 PM",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900",
    latitude: 19.6401,
    longitude: -99.2356
  }
];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function lngLatToWorld({ latitude, longitude }: LatLng, zoom: number) {
  const scale = tileSize * 2 ** zoom;
  const latRad = latitude * Math.PI / 180;
  const x = (longitude + 180) / 360 * scale;
  const y = (0.5 - Math.log((1 + Math.sin(latRad)) / (1 - Math.sin(latRad))) / (4 * Math.PI)) * scale;
  return { x, y };
}

function worldToLngLat(x: number, y: number, zoom: number): LatLng {
  const scale = tileSize * 2 ** zoom;
  const longitude = x / scale * 360 - 180;
  const n = Math.PI - 2 * Math.PI * y / scale;
  const latitude = 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { latitude, longitude };
}

export function SafePoints() {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; center: LatLng } | null>(null);
  const [activeId, setActiveId] = useState(verifiedPoints[0].id);
  const [center, setCenter] = useState<LatLng>(defaultCenter);
  const [zoom, setZoom] = useState(13);
  const [size, setSize] = useState({ width: 1100, height: 440 });
  const activePoint = verifiedPoints.find((point) => point.id === activeId) || verifiedPoints[0];

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const resizeObserver = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width: Math.max(1, width), height: Math.max(1, height) });
    });

    function lockPageScroll(event: WheelEvent) {
      event.preventDefault();
      event.stopPropagation();
      setZoom((current) => clamp(current + (event.deltaY < 0 ? 1 : -1), minZoom, maxZoom));
    }

    resizeObserver.observe(map);
    map.addEventListener("wheel", lockPageScroll, { passive: false });
    return () => {
      resizeObserver.disconnect();
      map.removeEventListener("wheel", lockPageScroll);
    };
  }, []);

  const centerWorld = useMemo(() => lngLatToWorld(center, zoom), [center, zoom]);
  const topLeft = {
    x: centerWorld.x - size.width / 2,
    y: centerWorld.y - size.height / 2
  };

  const tiles = useMemo(() => {
    const startX = Math.floor(topLeft.x / tileSize);
    const endX = Math.floor((topLeft.x + size.width) / tileSize);
    const startY = Math.floor(topLeft.y / tileSize);
    const endY = Math.floor((topLeft.y + size.height) / tileSize);
    const maxTile = 2 ** zoom;
    const nextTiles: Array<{ key: string; x: number; y: number; wrappedX: number; left: number; top: number }> = [];

    for (let x = startX; x <= endX; x += 1) {
      for (let y = startY; y <= endY; y += 1) {
        if (y < 0 || y >= maxTile) continue;
        const wrappedX = ((x % maxTile) + maxTile) % maxTile;
        nextTiles.push({
          key: `${zoom}-${x}-${y}`,
          x,
          y,
          wrappedX,
          left: x * tileSize - topLeft.x,
          top: y * tileSize - topLeft.y
        });
      }
    }

    return nextTiles;
  }, [size.height, size.width, topLeft.x, topLeft.y, zoom]);

  function selectPoint(point: VerifiedPoint) {
    setActiveId(point.id);
    setCenter({ latitude: point.latitude, longitude: point.longitude });
    setZoom((current) => Math.max(current, 14));
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button, a")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      center
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const dragStart = dragStartRef.current;
    if (!dragStart) return;

    const startWorld = lngLatToWorld(dragStart.center, zoom);
    const nextWorldX = startWorld.x - (event.clientX - dragStart.x);
    const nextWorldY = startWorld.y - (event.clientY - dragStart.y);
    setCenter(worldToLngLat(nextWorldX, nextWorldY, zoom));
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    dragStartRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function useNearby() {
    if (!navigator.geolocation) {
      setCenter(defaultCenter);
      setZoom(13);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCenter({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        setZoom(14);
      },
      () => {
        setCenter(defaultCenter);
        setZoom(13);
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
    );
  }

  return (
    <section className="verified-points-page">
      <header className="verified-points-header">
        <div>
          <h1>Puntos de Entrega Verificados</h1>
          <p>Zonas con alta seguridad, videovigilancia y flujo peatonal para realizar tus compras.</p>
        </div>
        <button type="button" onClick={useNearby}><LocateFixed size={20} /> Cerca de mi</button>
      </header>

      <div
        className="verified-map"
        ref={mapRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="application"
        aria-label="Mapa de puntos de entrega verificados"
      >
        <div className="map-tile-layer">
          {tiles.map((tile) => (
            <img
              alt=""
              className="map-tile"
              draggable={false}
              key={tile.key}
              src={`https://tile.openstreetmap.org/${zoom}/${tile.wrappedX}/${tile.y}.png`}
              style={{ left: tile.left, top: tile.top }}
            />
          ))}
        </div>
        <div className="verified-map-label"><span /> Zonas Verificadas ({activePoint.area})</div>
        <div className="verified-zoom-controls">
          <button type="button" onClick={() => setZoom((current) => clamp(current + 1, minZoom, maxZoom))}>+</button>
          <button type="button" onClick={() => setZoom((current) => clamp(current - 1, minZoom, maxZoom))}>-</button>
        </div>
        {verifiedPoints.map((point) => {
          const world = lngLatToWorld({ latitude: point.latitude, longitude: point.longitude }, zoom);

          return (
            <button
              className={`verified-map-pin ${point.id === activeId ? "active" : ""}`}
              key={point.id}
              style={{ left: world.x - topLeft.x, top: world.y - topLeft.y }}
              type="button"
              onClick={() => selectPoint(point)}
              title={point.name}
            >
              <span />
            </button>
          );
        })}
      </div>

      <section className="verified-card-grid">
        {verifiedPoints.map((point) => (
          <article className={`verified-card ${point.id === activeId ? "active" : ""}`} key={point.id} onClick={() => selectPoint(point)}>
            <div className="verified-card-media">
              <img src={point.image} alt={point.name} />
              <span>Seguro</span>
            </div>
            <div className="verified-card-body">
              <h2>{point.name}</h2>
              <p>{point.description}</p>
              <div className="verified-card-meta">
                <span><Video size={16} /> {point.level}</span>
                <span><Clock size={16} /> Sugerido: {point.schedule}</span>
                <span><MapPin size={16} /> {point.area}</span>
              </div>
              <button type="button" onClick={(event) => {
                event.stopPropagation();
                selectPoint(point);
              }}><ShieldCheck size={16} /> Ver en mapa</button>
            </div>
          </article>
        ))}
      </section>
    </section>
  );
}
