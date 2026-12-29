import { BRANCHES, SITE_CONFIG } from '@config/site';
import { createFallbackHomePayload } from '@data/fallback';
import { apiRequest } from '@lib/api-client';
import type {
  AcademyEvent,
  AcademyPlan,
  AcademyPlanDetail,
  ContactMessagePayload,
  ContactMessageResponse,
  HomePayload,
  LandingPageConfig,
  LandingPayload,
  LeadSubmissionPayload,
  LeadSubmissionResponse,
} from '@models/academy';

export const DEFAULT_LANDING_CONFIG: LandingPageConfig = {
  badge_texto: 'INSCRIPCIONES ABIERTAS 2026 · CUPOS LIMITADOS',
  titulo: 'Transforma tu Talento en una Carrera Profesional de Belleza',
  subtitulo:
    'Aprende alta peluquería, colorimetría, barbería o cosmetología con práctica real desde las primeras clases, docentes activos en pasarela y certificación en nuestras sedes de Quillacollo, Sacaba y Tiquipaya.',
  urgencia_texto: 'Nuevos inicios cada mes · Turnos mañana, tarde, noche y sábados',
  cta_texto: 'Solicitar Mi Cupo Ahora',
  hero_imagen_url: '/images/hero-editorial-model.jpg',
  form_titulo: 'Postula a tu Programa Favorito',
  form_subtitulo:
    'Elige el curso o carrera que te interesa y un asesor de admisiones te contactará hoy mismo.',
  beneficios_json: [
    {
      titulo: 'Práctica Real en Salón',
      descripcion:
        'Aprende atendiendo casos reales con equipamiento profesional y supervisión docente constante.',
    },
    {
      titulo: 'Docentes en Ejercicio',
      descripcion:
        'Estilistas, coloristas y cosmetólogos activos que te enseñan técnicas vigentes de tendencia.',
    },
    {
      titulo: 'Galas y Pasarelas en Vivo',
      descripcion:
        'Construye tu portafolio participando en producciones editoriales, backstage y graduaciones.',
    },
    {
      titulo: '3 Sedes y Horarios Flexibles',
      descripcion:
        'Estudia en Quillacollo, Sacaba o Tiquipaya en el turno que mejor se adapte a tu rutina.',
    },
  ],
  galeria_json: [
    {
      imagen_url: '/images/course-styling-scissors.jpg',
      caption: 'Prácticas reales de estilismo y corte profesional',
    },
    {
      imagen_url: '/images/course-colorimetry-hair.jpg',
      caption: 'Laboratorio de colorimetría y balayage de autor',
    },
    {
      imagen_url: '/images/event-fashion-backstage.jpg',
      caption: 'Experiencia real en backstage y pasarelas',
    },
    {
      imagen_url: '/images/event-graduation-gala.jpg',
      caption: 'Gala de graduación y certificación institucional',
    },
  ],
  testimonio_texto:
    'En Moderna Dallas no solo aprendí técnica; desde el primer mes practiqué en salón real y al egresar abrí mi propio estudio con clientela fija.',
  testimonio_autor: 'Egresada de Alta Peluquería y Colorimetría · Moderna Dallas',
  activo: true,
};

const CACHE_KEY = 'md_academy_home_v3';
const CLIENT_CACHE_TTL_MS = 3 * 60 * 1000;

interface LaravelHomeResponse {
  hero_slides: {
    id: number;
    titulo: string;
    subtitulo: string | null;
    imagen_url: string | null;
    orden: number;
    activo: boolean;
  }[];
  courses: {
    id: number;
    titulo: string;
    categoria: string;
    duracion: string;
    precio: number;
    descripcion: string | null;
    pensum_json: { modulo: string; tema: string; horas?: number }[] | null;
    imagen_url: string | null;
    destacado: boolean;
  }[];
  events: {
    id: number;
    titulo: string;
    tipo: 'gala' | 'pasarela' | 'excursion';
    fecha: string | null;
    descripcion: string | null;
    portada_url: string | null;
    photos?: { id: number; imagen_url: string; caption: string | null }[];
  }[];
  settings_map?: Record<string, string>;
  stats?: {
    yearsExperience?: number;
    employabilityRate?: number;
    branchesCount?: number;
    activePrograms?: number;
  };
  generated_at?: string;
}

function parseDurationMonths(raw: string): number {
  const match = raw.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : 6;
}

function mapCategoryKey(raw: string): AcademyPlan['categoryKey'] {
  const normalized = raw.toLowerCase();
  if (normalized.includes('completo') || normalized.includes('carrera')) return 'completo';
  if (normalized.includes('taller') || normalized.includes('especial')) return 'taller';
  if (normalized.includes('perfec')) return 'perfeccionamiento';
  return 'curso';
}

function adaptLaravelHome(raw: LaravelHomeResponse): HomePayload {
  const fallback = createFallbackHomePayload();
  const settings = raw.settings_map ?? {};

  const branches = BRANCHES.map((b) => {
    const customAddr = settings[`direccion_${b.slug}`];
    const customSchedule = settings.horarios_atencion;
    const customWa = b.slug === 'quillacollo' ? settings.whatsapp_principal : undefined;
    return {
      ...b,
      address: customAddr || b.address,
      shortAddress: customAddr || b.shortAddress,
      schedule: customSchedule || b.schedule,
      whatsapp: customWa || b.whatsapp,
    };
  });

  const plans: AcademyPlan[] = (raw.courses ?? []).map((course) => {
    const categoryKey = mapCategoryKey(course.categoria);

    return {
      id: course.id,
      branch: 'general',
      name: course.titulo,
      shortName: course.titulo,
      description: course.descripcion || 'Formación práctica en salón real con docentes activos.',
      typeCode: categoryKey === 'completo' ? 1 : categoryKey === 'taller' ? 3 : 2,
      typeLabel:
        categoryKey === 'completo'
          ? 'Carrera Completa'
          : categoryKey === 'taller'
            ? 'Taller de Especialización'
            : 'Curso Especializado',
      categoryKey,
      badgeText: course.destacado ? 'DESTACADO · MATRÍCULA ABIERTA' : 'INSCRIPCIONES ABIERTAS',
      durationMonths: parseDurationMonths(course.duracion),
      durationLabel: course.duracion,
      enrollmentFee: 0,
      monthlyFee: Number(course.precio) || 0,
      totalHours: 0,
      image: course.imagen_url,
      shifts: ['Mañana', 'Tarde', 'Sábado'],
      schedules: [],
      modulesCount: 0,
      syllabusPreview: [],
    };
  });

  const events: AcademyEvent[] = (raw.events ?? []).map((ev) => ({
    id: ev.id,
    branch: 'general',
    title: ev.titulo,
    description: ev.descripcion || '',
    type: ev.tipo,
    typeLabel:
      ev.tipo === 'gala' ? 'Gala' : ev.tipo === 'pasarela' ? 'Pasarela' : 'Excursión',
    galleryCategory: ev.tipo === 'excursion' ? 'excursiones' : 'eventos',
    date: ev.fecha || '',
    schedule: '',
    priceStudent: 0,
    pricePresale: null,
    priceExternal: null,
    image: ev.portada_url,
    photos: (ev.photos ?? []).map((p) => ({
      url: p.imagen_url,
      description: p.caption || '',
    })),
  }));

  const sliders = (raw.hero_slides ?? []).map((s) => ({
    id: s.id,
    title: s.titulo,
    description: s.subtitulo || '',
    buttonLabel: 'Explorar Programas',
    buttonLink: '/cursos',
    image: s.imagen_url,
  }));

  return {
    ...fallback,
    branch: branches[0],
    branches,
    sliders: sliders.length > 0 ? sliders : fallback.sliders,
    plans: plans.length > 0 ? plans : fallback.plans,
    events: events.length > 0 ? events : fallback.events,
    articles: fallback.articles,
    settings,
    stats: {
      ...fallback.stats,
      yearsExperience: raw.stats?.yearsExperience ?? fallback.stats.yearsExperience,
      employabilityRate: raw.stats?.employabilityRate ?? fallback.stats.employabilityRate,
      branchesCount: raw.stats?.branchesCount ?? 3,
      activePrograms: plans.length || fallback.stats.activePrograms,
    },
    generatedAt: raw.generated_at || new Date().toISOString(),
    source: 'api',
  };
}

/**
 * Fetches website content from Laravel CMS API (`GET /api/v1/public/home`)
 * or legacy Yii2 API, with automatic static fallback.
 */
export async function fetchHomeData(
  options: { useClientCache?: boolean; timeoutMs?: number } = {}
): Promise<HomePayload> {
  const { useClientCache = false, timeoutMs = 4500 } = options;
  const provider = SITE_CONFIG.apiProvider;

  if (useClientCache && typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(`${CACHE_KEY}_${provider}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { expiresAt: number; payload: HomePayload };
        if (parsed.expiresAt > Date.now() && parsed.payload) {
          return parsed.payload;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  if (!SITE_CONFIG.apiBaseUrl) {
    return createFallbackHomePayload();
  }

  try {
    let normalized: HomePayload;

    if (provider === 'yii2') {
      const payload = await apiRequest<HomePayload>('/api/website/home?sucursal=quillacollo', {
        timeoutMs,
      });
      normalized = { ...payload, source: 'api' };
    } else {
      const laravelPayload = await apiRequest<LaravelHomeResponse>('/api/v1/public/home', {
        timeoutMs,
      });
      normalized = adaptLaravelHome(laravelPayload);
    }

    if (useClientCache && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(
          `${CACHE_KEY}_${provider}`,
          JSON.stringify({ expiresAt: Date.now() + CLIENT_CACHE_TTL_MS, payload: normalized })
        );
      } catch {
        // Ignore storage errors
      }
    }

    return normalized;
  } catch {
    return createFallbackHomePayload();
  }
}

export async function fetchPlanDetail(planId: number): Promise<AcademyPlanDetail | null> {
  if (!SITE_CONFIG.apiBaseUrl) return null;

  try {
    if (SITE_CONFIG.apiProvider === 'yii2') {
      const response = await apiRequest<{ data: AcademyPlanDetail }>(
        `/api/website/plan?id=${encodeURIComponent(String(planId))}&sucursal=quillacollo`,
        { timeoutMs: 5000 }
      );
      return response.data ?? null;
    }

    const response = await apiRequest<{
      data: {
        id: number;
        titulo: string;
        categoria: string;
        duracion: string;
        precio: number;
        descripcion: string | null;
        pensum_json: { modulo: string; tema: string; horas?: number }[] | null;
        imagen_url: string | null;
      };
    }>(`/api/v1/public/courses/${encodeURIComponent(String(planId))}`, { timeoutMs: 5000 });

    const course = response.data;
    if (!course) return null;
    const pensum = Array.isArray(course.pensum_json) ? course.pensum_json : [];

    return {
      id: course.id,
      branch: 'general',
      name: course.titulo,
      shortName: course.titulo,
      description: course.descripcion || '',
      typeCode: 1,
      typeLabel: course.categoria,
      categoryKey: mapCategoryKey(course.categoria),
      badgeText: 'MATRÍCULA ABIERTA',
      durationMonths: parseDurationMonths(course.duracion),
      durationLabel: course.duracion,
      enrollmentFee: 0,
      monthlyFee: Number(course.precio) || 0,
      totalHours: pensum.reduce((acc, m) => acc + (Number(m.horas) || 0), 0),
      image: course.imagen_url,
      schedules: [],
      gallery: [],
      modules: pensum.map((m, idx) => ({
        id: idx + 1,
        code: m.modulo,
        name: m.tema,
        theoryHours: Math.round((Number(m.horas) || 0) * 0.3),
        practiceHours: Math.round((Number(m.horas) || 0) * 0.7),
        topics: [],
      })),
      topics: pensum.map((m) => `${m.modulo}: ${m.tema}`),
    };
  } catch {
    return null;
  }
}

export async function fetchLandingData(
  options: { timeoutMs?: number } = {}
): Promise<LandingPayload> {
  const { timeoutMs = 4500 } = options;
  const fallbackHome = createFallbackHomePayload();

  if (!SITE_CONFIG.apiBaseUrl || SITE_CONFIG.apiProvider !== 'laravel') {
    return {
      config: DEFAULT_LANDING_CONFIG,
      courses: fallbackHome.plans,
      settings: {},
      source: 'fallback',
    };
  }

  try {
    const raw = await apiRequest<{
      config?: Partial<LandingPageConfig>;
      courses?: LaravelHomeResponse['courses'];
      settings_map?: Record<string, string>;
    }>('/api/v1/public/landing', { timeoutMs });

    const adapted = adaptLaravelHome({
      hero_slides: [],
      courses: raw.courses ?? [],
      events: [],
      settings_map: raw.settings_map ?? {},
    });

    const config: LandingPageConfig = {
      ...DEFAULT_LANDING_CONFIG,
      ...(raw.config ?? {}),
      beneficios_json:
        Array.isArray(raw.config?.beneficios_json) && raw.config.beneficios_json.length > 0
          ? raw.config.beneficios_json
          : DEFAULT_LANDING_CONFIG.beneficios_json,
      galeria_json:
        Array.isArray(raw.config?.galeria_json) && raw.config.galeria_json.length > 0
          ? raw.config.galeria_json
          : DEFAULT_LANDING_CONFIG.galeria_json,
    };

    return {
      config,
      courses: adapted.plans,
      settings: raw.settings_map ?? {},
      source: 'api',
    };
  } catch {
    return {
      config: DEFAULT_LANDING_CONFIG,
      courses: fallbackHome.plans,
      settings: {},
      source: 'fallback',
    };
  }
}

export async function submitContactMessage(
  payload: ContactMessagePayload
): Promise<ContactMessageResponse> {
  return apiRequest<ContactMessageResponse>('/api/v1/public/contact-messages', {
    method: 'POST',
    body: {
      nombre: payload.nombre,
      celular: payload.celular,
      email: payload.email || null,
      mensaje: payload.mensaje,
      website: payload.website,
    },
    timeoutMs: 8000,
  });
}

export async function submitAdmissionLead(
  payload: LeadSubmissionPayload
): Promise<LeadSubmissionResponse> {
  if (SITE_CONFIG.apiProvider === 'yii2') {
    return apiRequest<LeadSubmissionResponse>('/api/website/interesado', {
      method: 'POST',
      body: { ...payload, sucursal: 'quillacollo' },
      timeoutMs: 8000,
    });
  }

  return apiRequest<LeadSubmissionResponse>('/api/v1/public/leads', {
    method: 'POST',
    body: {
      sucursal: payload.sucursal || 'quillacollo',
      origen: payload.origen || 'landing_page',
      nombre: payload.nombre,
      celular: payload.celular,
      email: payload.email || null,
      course_id: payload.plan_id ?? null,
      programa: payload.programa || null,
      turno_preferido: payload.turno_preferido || null,
      observacion: payload.observacion || null,
      website: payload.website,
    },
    timeoutMs: 8000,
  });
}
