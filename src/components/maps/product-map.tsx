"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { LocateFixed, Navigation } from "lucide-react";
import type { ProductSummary } from "@/components/catalog/types";

type ProductMapProps = {
  products: ProductSummary[];
  compact?: boolean;
  title?: string;
  selectedProductId?: string;
  onSelectProduct?: (id: string) => void;
};

type LatLng = {
  latitude: number;
  longitude: number;
};

type FindMeLocation = Partial<LatLng> & {
  label?: string;
};

const defaultCenter = { latitude: 19.5585, longitude: -99.2616 };
const tileSize = 256;
const minZoom = 11;
const maxZoom = 16;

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

function getProductsCenter(products: ProductSummary[]) {
  const validProducts = products.filter((product) => Number.isFinite(product.latitude) && Number.isFinite(product.longitude));
  if (!validProducts.length) return defaultCenter;

  return {
    latitude: validProducts.reduce((sum, product) => sum + product.latitude, 0) / validProducts.length,
    longitude: validProducts.reduce((sum, product) => sum + product.longitude, 0) / validProducts.length
  };
}

function getInitialZoom(products: ProductSummary[]) {
  if (products.length <= 1) return 14;

  const latitudes = products.map((product) => product.latitude);
  const longitudes = products.map((product) => product.longitude);
  const latSpan = Math.max(...latitudes) - Math.min(...latitudes);
  const lngSpan = Math.max(...longitudes) - Math.min(...longitudes);
  const span = Math.max(latSpan, lngSpan);

  if (span > 0.1) return 11;
  if (span > 0.055) return 12;
  if (span > 0.025) return 13;
  return 14;
}

export function ProductMap({ products, compact = false, title = "Productos cercanos", selectedProductId, onSelectProduct }: ProductMapProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; center: LatLng } | null>(null);
  const [center, setCenter] = useState<LatLng>(() => getProductsCenter(products));
  const [zoom, setZoom] = useState(() => getInitialZoom(products));
  const [size, setSize] = useState({ width: 900, height: compact ? 300 : 420 });
  const [internalSelectedProductId, setInternalSelectedProductId] = useState<string | undefined>();
  const [userLocation, setUserLocation] = useState<FindMeLocation | null>(null);
  const visibleProducts = products.slice(0, compact ? 8 : 28);
  const activeProductId = selectedProductId || internalSelectedProductId;
  const activeProduct = visibleProducts.find((product) => product.id === activeProductId);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const resizeObserver = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width: Math.max(1, width), height: Math.max(1, height) });
    });

    resizeObserver.observe(viewport);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    function lockPageScrollOnMap(event: globalThis.WheelEvent) {
      event.preventDefault();
      event.stopPropagation();
      setZoom((current) => clamp(current + (event.deltaY < 0 ? 1 : -1), minZoom, maxZoom));
    }

    viewport.addEventListener("wheel", lockPageScrollOnMap, { passive: false });
    return () => viewport.removeEventListener("wheel", lockPageScrollOnMap);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setCenter(getProductsCenter(products));
      setZoom(getInitialZoom(products));
    });

    return () => window.cancelAnimationFrame(frame);
  }, [products]);

  useEffect(() => {
    function readStoredLocation() {
      try {
        const rawLocation = window.localStorage.getItem("findmeLocation");
        if (!rawLocation) return;
        const parsed = JSON.parse(rawLocation) as FindMeLocation;
        setUserLocation(parsed);
        if (Number.isFinite(parsed.latitude) && Number.isFinite(parsed.longitude)) {
          setCenter({ latitude: Number(parsed.latitude), longitude: Number(parsed.longitude) });
        }
      } catch (error) {
        console.warn("No se pudo leer la ubicacion guardada:", error);
      }
    }

    function syncLocation(event: Event) {
      const customEvent = event as CustomEvent<FindMeLocation>;
      const nextLocation = customEvent.detail;
      setUserLocation(nextLocation);
      if (Number.isFinite(nextLocation.latitude) && Number.isFinite(nextLocation.longitude)) {
        setCenter({ latitude: Number(nextLocation.latitude), longitude: Number(nextLocation.longitude) });
        setZoom((current) => Math.max(current, 14));
      }
    }

    readStoredLocation();
    window.addEventListener("findme:location-change", syncLocation);
    return () => window.removeEventListener("findme:location-change", syncLocation);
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

  function persistLocation(location: FindMeLocation) {
    setUserLocation(location);
    window.localStorage.setItem("findmeLocation", JSON.stringify(location));
    window.dispatchEvent(new CustomEvent("findme:location-change", { detail: location }));
  }

  function updateCurrentLocation() {
    if (!navigator.geolocation) {
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          label: userLocation?.label,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
        persistLocation(location);
        setCenter({ latitude: location.latitude, longitude: location.longitude });
        setZoom(14);
      },
      () => undefined,
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
    );
  }

  function selectProduct(productId: string) {
    setInternalSelectedProductId(productId);
    onSelectProduct?.(productId);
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

  return (
    <section className={`product-map-card ${compact ? "compact" : ""}`}>
      <header>
        <div>
          <span className="eyebrow"><Navigation size={15} /> Mapa local</span>
          <h3>{title}</h3>
        </div>
        <span>{products.length} punto(s)</span>
      </header>

      <div
        className="real-map interactive"
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="application"
        aria-label={title}
      >
        <div className="map-tile-layer">
          {tiles.map((tile) => (
            // eslint-disable-next-line @next/next/no-img-element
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
        <div className="map-overlay-gradient" />
        {Number.isFinite(userLocation?.latitude) && Number.isFinite(userLocation?.longitude) ? (() => {
          const point = lngLatToWorld({ latitude: Number(userLocation?.latitude), longitude: Number(userLocation?.longitude) }, zoom);

          return (
            <span
              className="user-marker real"
              aria-label="Tu punto actual"
              style={{ left: point.x - topLeft.x, top: point.y - topLeft.y }}
            />
          );
        })() : null}
        <div className="map-controls">
          <button type="button" aria-label="Actualizar ubicacion actual" title="Actualizar ubicacion actual" onClick={updateCurrentLocation}><LocateFixed size={16} /></button>
        </div>
        {visibleProducts.map((product) => {
          const point = lngLatToWorld({ latitude: product.latitude, longitude: product.longitude }, zoom);
          const left = point.x - topLeft.x;
          const top = point.y - topLeft.y;

          return (
            <button
              className={`map-marker product ${product.id === activeProductId ? "active" : ""}`}
              key={product.id}
              style={{ left, top }}
              type="button"
              onClick={() => selectProduct(product.id)}
              title={product.title}
            >
              <span />
            </button>
          );
        })}
        {activeProduct ? (() => {
          const point = lngLatToWorld({ latitude: activeProduct.latitude, longitude: activeProduct.longitude }, zoom);

          return (
            <article
              className="map-product-popup"
              style={{ left: point.x - topLeft.x, top: point.y - topLeft.y }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={activeProduct.image} alt={activeProduct.title} />
              <div>
                <strong>{activeProduct.title}</strong>
                <span>${activeProduct.price.toLocaleString("es-MX")} · {activeProduct.distance} km</span>
                <small>{activeProduct.seller}</small>
                <Link href={`/productos/${activeProduct.id}`}>Ver producto</Link>
              </div>
            </article>
          );
        })() : null}
      </div>

      {!compact ? (
        <div className="map-product-strip">
          {products.slice(0, 4).map((product) => (
            <Link href={`/productos/${product.id}`} key={product.id}>
              <strong>{product.title}</strong>
              <small>{product.distance} km · ${product.price.toLocaleString("es-MX")}</small>
            </Link>
          ))}
        </div>
      ) : null}
    </section>
  );
}
