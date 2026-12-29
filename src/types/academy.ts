export type BranchSlug = 'general' | 'quillacollo' | 'sacaba' | 'tiquipaya';

export interface BranchInfo {
  slug: BranchSlug;
  name: string;
  label: string;
  city: string;
  shortAddress: string;
  address: string;
  phones: string[];
  whatsapp: string;
  schedule: string;
  isPrimary: boolean;
}

export interface AcademyStats {
  yearsExperience: number;
  employabilityRate: number;
  branchesCount: number;
  activePrograms: number;
  registeredStudents: number;
}

export interface PlanSchedule {
  id: number;
  turno: string;
  start: string;
  end: string;
  label: string;
  capacity: number;
  teacher: string;
}

export interface PlanModuleDetail {
  id: number;
  code: string;
  name: string;
  theoryHours: number;
  practiceHours: number;
  topics: string[];
}

export interface PlanPhoto {
  url: string;
  title: string;
  description: string;
}

export interface AcademyPlan {
  id: number;
  branch: BranchSlug;
  name: string;
  shortName: string;
  description: string;
  typeCode: number;
  typeLabel: string;
  categoryKey: 'completo' | 'curso' | 'taller' | 'perfeccionamiento';
  badgeText: string;
  durationMonths: number;
  durationLabel?: string;
  enrollmentFee: number;
  monthlyFee: number;
  totalHours: number;
  image: string | null;
  shifts: string[];
  schedules: PlanSchedule[];
  modulesCount: number;
  syllabusPreview: string[];
}

export interface AcademyPlanDetail extends Omit<AcademyPlan, 'shifts' | 'modulesCount' | 'syllabusPreview'> {
  gallery: PlanPhoto[];
  modules: PlanModuleDetail[];
  topics: string[];
}

export interface AcademyPromotion {
  id: number;
  branch: BranchSlug;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  planId: number | null;
  planName: string;
  image: string | null;
}

export interface EventPhoto {
  url: string;
  description: string;
}

export interface AcademyEvent {
  id: number;
  branch: BranchSlug;
  title: string;
  description: string;
  type: string;
  typeLabel: string;
  galleryCategory: 'eventos' | 'excursiones';
  date: string;
  schedule: string;
  priceStudent: number;
  pricePresale: number | null;
  priceExternal: number | null;
  image: string | null;
  photos: EventPhoto[];
}

export interface ArticleParagraph {
  subtitle: string;
  content: string;
}

export interface AcademyArticle {
  id: number;
  branch: BranchSlug;
  title: string;
  summary: string;
  date: string;
  typeCode: number;
  typeLabel: string;
  galleryCategory: 'eventos' | 'excursiones';
  image: string | null;
  photos: string[];
  paragraphs: ArticleParagraph[];
}

export interface AcademySlider {
  id: number;
  title: string;
  description: string;
  buttonLabel: string;
  buttonLink: string;
  image: string | null;
}

export interface AcademyTeacher {
  id: number;
  fullName: string;
  profession: string;
  photo: string | null;
}

export interface HomePayload {
  branch: BranchInfo;
  branches: BranchInfo[];
  currency: string;
  stats: AcademyStats;
  sliders: AcademySlider[];
  plans: AcademyPlan[];
  promotions: AcademyPromotion[];
  events: AcademyEvent[];
  articles: AcademyArticle[];
  teachers: AcademyTeacher[];
  settings?: Record<string, string>;
  generatedAt: string;
  source?: 'api' | 'fallback';
}

export interface LandingPageBenefit {
  titulo: string;
  descripcion: string;
}

export interface LandingPagePhoto {
  imagen_url: string;
  caption?: string | null;
}

export interface LandingPageConfig {
  id?: number;
  badge_texto: string;
  titulo: string;
  subtitulo: string;
  urgencia_texto: string;
  cta_texto: string;
  hero_imagen_url: string | null;
  form_titulo: string;
  form_subtitulo: string;
  beneficios_json: LandingPageBenefit[];
  galeria_json: LandingPagePhoto[];
  testimonio_texto: string;
  testimonio_autor: string;
  activo: boolean;
}

export interface LandingPayload {
  config: LandingPageConfig;
  courses: AcademyPlan[];
  settings: Record<string, string>;
  source: 'api' | 'fallback';
}

export interface ContactMessagePayload {
  nombre: string;
  celular: string;
  email?: string;
  mensaje: string;
  website?: string;
}

export interface ContactMessageResponse {
  ok: boolean;
  id?: number;
  message: string;
}

export interface LeadSubmissionPayload {
  sucursal: BranchSlug;
  origen?: string;
  nombre: string;
  apellido?: string;
  celular: string;
  email?: string;
  plan_id?: number | null;
  plan_horario_id?: number | null;
  programa?: string;
  turno_preferido?: string;
  observacion?: string;
  medio_informativo?: string;
  website?: string;
}

export interface LeadSubmissionResponse {
  ok: boolean;
  id?: number;
  branch?: BranchSlug;
  branchName?: string;
  message: string;
}
