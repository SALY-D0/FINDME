# Integraciones FindMe!

## Auto Publicador IA

El frontend llama a:

```txt
POST /api/ai/autopublisher
```

El servidor decide el proveedor con:

```txt
AUTO_PUBLISHER_PROVIDER=openai | n8n | fallback
```

### OpenAI

Variables necesarias:

```txt
OPENAI_API_KEY=
OPENAI_AUTO_PUBLISHER_MODEL=gpt-4.1-mini
```

### n8n

Variables necesarias:

```txt
AUTO_PUBLISHER_PROVIDER=n8n
N8N_AUTO_PUBLISHER_WEBHOOK_URL=
N8N_WEBHOOK_SECRET=
```

El webhook de n8n recibe:

```json
{
  "source": "web",
  "imageCount": 2,
  "input": {
    "nombre": "Taladro 20V",
    "categoria": "Herramientas",
    "condicion": "Nuevo",
    "precio": 1350,
    "stock": 4,
    "notas": "Incluye cargador",
    "ubicacion": "Ciudad Lopez Mateos"
  }
}
```

Debe responder JSON compatible con:

```json
{
  "titulo": "Taladro Inalambrico 20V",
  "descripcion": "Descripcion comercial",
  "categoria": "Herramientas",
  "condicion": "Nuevo",
  "precio_sugerido": 1499,
  "caracteristicas": ["Bateria 20V"],
  "etiquetas": ["taladro", "herramientas"],
  "estado": "disponible",
  "promocion": "Promocionar en carrusel PRO"
}
```

## Publicacion en Supabase

El boton `Publicar ahora` llama a:

```txt
POST /api/ai/publish
```

Requiere sesion de vendedor. Inserta en `productos`.

## WhatsApp Business

Configura el webhook de Meta hacia:

```txt
https://TU-DOMINIO.com/api/whatsapp/webhook
```

Variables necesarias:

```txt
WHATSAPP_VERIFY_TOKEN=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_GRAPH_API_VERSION=
N8N_WHATSAPP_WEBHOOK_URL=
```

El `GET` valida el webhook con `WHATSAPP_VERIFY_TOKEN`.

El `POST`:

1. Recibe mensajes de WhatsApp.
2. Extrae texto y telefono.
3. Reenvia el payload a `N8N_WHATSAPP_WEBHOOK_URL`.
4. Responde por WhatsApp si estan configurados token, phone number id y version de Graph API.

