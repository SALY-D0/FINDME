import Link from "next/link";
import { Compass, Home, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <section className="not-found-card">
        <span className="not-found-code"><SearchX size={22} /> 404</span>
        <h1>No encontramos esta ruta</h1>
        <p>La pagina pudo cambiar de lugar o ya no existe. Vuelve al inicio o explora productos cercanos en FindMe!.</p>
        <div className="hero-actions">
          <Link className="primary-action" href="/"><Home size={18} /> Ir al inicio</Link>
          <Link className="secondary-action" href="/explorar-cerca"><Compass size={18} /> Explorar cerca</Link>
        </div>
      </section>
    </main>
  );
}
