# Moderna Dallas — Sitio Web Oficial (Astro + Yii2)

Sitio web institucional de **Academia Moderna Dallas** construido con **Astro (SSG)**, **TypeScript** y **Tailwind CSS**, diseñado bajo el sistema visual editorial *Moderna Dallas — Editorial Beauty Academy* y conectado al backend **`adminmodernadallas` (Yii2)** para operar con alto rendimiento en **hosting compartido (cPanel / Apache / LiteSpeed)**.

---

## Arquitectura y Escalabilidad

```
website/
├── astro.config.mjs            # Salida 100% estática (dist/) + Sitemap + compresión HTML
├── tailwind.config.mjs         # Tokens editoriales (alabastro #FBF9F7, carmesí #8C000D/#B4151B, Raleway, Playfair Display, Red Hat Mono)
├── public/
│   ├── .htaccess               # Seguridad, Gzip, caché inmutable /_astro/ y página 404 para cPanel
│   ├── robots.txt
│   └── images/                 # Activos editoriales y logotipo oficial
└── src/
    ├── config/site.ts          # Configuración general, navegación y 3 sedes (Quillacollo, Sacaba, Tiquipaya)
    ├── types/academy.ts        # Contratos TypeScript alineados con la API Yii2
    ├── lib/
    │   ├── api-client.ts       # Cliente fetch con timeout y manejo tipado de errores
    │   ├── academy-service.ts  # Servicios de dominio + caché SWR en cliente + fallback resiliente
    │   └── formatters.ts       # Formato de moneda (Bs.), fechas, duraciones y URLs WhatsApp
    ├── data/fallback.ts        # Datos editoriales de respaldo para compilaciones offline
    ├── layouts/BaseLayout.astro# SEO, Open Graph, JSON-LD EducationalOrganization y shell principal
    ├── components/
    │   ├── ui/                 # Badge, Button, SectionHeader
    │   ├── layout/             # Navbar flotante (selector de sede + búsqueda rápida) y Footer
    │   └── sections/           # Hero, BentoShowcase, Courses, EventsGallery, AboutCampus, AdmissionsForm, SyllabusModal
    ├── scripts/academy-app.ts  # Hidratación en vivo por sede, filtros, modal de plan de estudios y envío de leads
    └── pages/                  # /, /cursos, /eventos, /nosotros, /contacto, /404
```

### Estrategia Híbrida para Hosting Compartido (SSG + Hidratación en Vivo)

1. **Compilación Estática (SSG)**: `npm run build` genera una carpeta `dist/` de HTML/CSS/JS puro sin necesidad de Node.js en producción. Si el backend `adminmodernadallas` está disponible al compilar, captura instantáneas actualizadas para SEO; si está offline, usa `src/data/fallback.ts`.
2. **Hidratación Progresiva (Multi-Sede)**: En el navegador, el sitio sincroniza en segundo plano con `/api/website/home?sucursal=...` (con caché de sesión de 3 minutos) para reflejar cambios en cursos, horarios, promociones y eventos sin tener que recompilar el sitio.
3. **Captura Real de Interesados**: El formulario de admisiones envía directamente a `POST /api/website/interesado`, creando registros en las tablas `interesado` e `interesado_plan` de la sucursal elegida (`quillacollo`, `sacaba` o `tiquipaya`) con protección honeypot y rate-limiting en backend.

---

## Endpoints Yii2 (`adminmodernadallas`)

Agregados en `adminmodernadallas/modules/api/v1/controllers/WebsiteController.php` y `adminmodernadallas/services/WebsiteApiService.php`:

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/website/home?sucursal=quillacollo` | Carga consolidada y cacheada (5 min) para inicio |
| `GET` | `/api/website/planes?sucursal=quillacollo` | Planes/cursos activos con horarios y resumen de módulos |
| `GET` | `/api/website/plan?id=1&sucursal=quillacollo` | Detalle completo de un plan (módulos, temas, horarios y fotos) |
| `GET` | `/api/website/eventos?sucursal=quillacollo` | Seminarios, graduaciones, talleres y excursiones |
| `GET` | `/api/website/articulos?sucursal=quillacollo` | Artículos informativos y galería fotográfica |
| `GET` | `/api/website/promociones?sucursal=quillacollo` | Promociones vigentes vinculadas a planes |
| `GET` | `/api/website/sucursales` | Información de las 3 sedes (Quillacollo, Sacaba, Tiquipaya) |
| `POST` | `/api/website/interesado` | Registra un prospecto en `interesado` + `interesado_plan` |

---

## Desarrollo Local

```bash
cd website
cp .env.example .env
npm install
npm run dev
```

Edita `.env` con la URL de tu servidor local de `adminmodernadallas`, por ejemplo:

```env
PUBLIC_SITE_URL=https://academiamodernadallas.com
PUBLIC_API_BASE_URL=http://localhost:8080
PUBLIC_DEFAULT_BRANCH=quillacollo
PUBLIC_WHATSAPP_NUMBER=59163186858
PUBLIC_ENABLE_LIVE_SYNC=true
```

---

## Despliegue en Hosting Compartido (cPanel / Apache)

1. **En `adminmodernadallas/.env`** (producción):
   Configura los orígenes permitidos para CORS y la URL pública del panel para resolver las fotos de `/storage/...`:
   ```env
   PUBLIC_ADMIN_URL=https://admin.academiamodernadallas.com
   WEBSITE_ALLOWED_ORIGINS=https://academiamodernadallas.com,https://www.academiamodernadallas.com
   ```
2. **En `website/.env.production`** (o variables de entorno antes del build):
   ```env
   PUBLIC_SITE_URL=https://academiamodernadallas.com
   PUBLIC_API_BASE_URL=https://admin.academiamodernadallas.com
   PUBLIC_DEFAULT_BRANCH=quillacollo
   PUBLIC_WHATSAPP_NUMBER=59163186858
   PUBLIC_ENABLE_LIVE_SYNC=true
   ```
3. **Compilar para producción**:
   ```bash
   npm run build
   ```
4. **Subir el contenido de `website/dist/`** a la carpeta `public_html/` de tu hosting compartido (incluyendo el archivo oculto `.htaccess`).
5. **Activar HTTPS** en `.htaccess` descomentando las reglas `RewriteRule` si tu cPanel no fuerza SSL automáticamente.
