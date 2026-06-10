# FindMeNext

Base inicial para migrar FindMe! desde HTML/CSS/JavaScript vanilla a Next.js.

## Stack propuesto

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase SSR + Supabase JS
- Lucide React para iconos
- Zod para validaciones futuras
- TanStack Query y Zustand para estado/cache cuando migremos datos reales

## Como correr

1. Copia `.env.example` a `.env.local`.
2. Coloca la anon key publica de Supabase.
3. Instala dependencias:

```bash
npm install
```

4. Inicia desarrollo:

```bash
npm run dev
```

## Convencion de rutas

Las paginas de comprador viven en:

- `/explorar-cerca`
- `/busqueda-avanzada`
- `/puntos-seguros`

Las paginas de vendedor viven en:

- `/vendedor/dashboard`
- `/vendedor/productos`
- `/vendedor/autopublicador-ia`

El layout ya aplica guard visual por rol usando `accountType` en `localStorage`.
La proteccion SSR real debe agregarse cuando se migre Supabase Auth con cookies.
