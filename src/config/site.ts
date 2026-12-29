import type { BranchInfo } from '@models/academy';

export const SITE_CONFIG = {
  name: 'Moderna Dallas',
  fullName: 'Moderna Dallas — Academia de Peluquería y Cosmetología',
  tagline: 'Calidad que distingue',
  description:
    'Formación de vanguardia en alta peluquería, colorimetría, cosmetología y estética profesional en Quillacollo, Sacaba y Tiquipaya. Más de 15 años preparando líderes de la belleza.',
  siteUrl: (import.meta.env.PUBLIC_SITE_URL || 'https://academiamodernadallas.com').replace(/\/$/, ''),
  apiBaseUrl: (import.meta.env.PUBLIC_API_BASE_URL || '').replace(/\/$/, ''),
  apiProvider: ((import.meta.env.PUBLIC_API_PROVIDER || 'laravel').toLowerCase() as 'laravel' | 'yii2'),
  whatsappNumber: import.meta.env.PUBLIC_WHATSAPP_NUMBER || '59163186858',
  enableLiveSync: (import.meta.env.PUBLIC_ENABLE_LIVE_SYNC ?? 'true') !== 'false',
  currency: 'Bs.',
  email: 'admisiones@academiamodernadallas.com',
  schedule: 'Lun–Vie: 08:30–12:30 / 14:30–19:30 · Sáb: 08:30–13:00',
  social: {
    facebook: 'https://www.facebook.com/academiamodernadallas',
    instagram: 'https://www.instagram.com/academiamodernadallas',
    tiktok: 'https://www.tiktok.com/@academiamodernadallas',
    youtube: '',
  },
} as const;

export const NAV_LINKS = [
  { label: 'Inicio', href: '/' },
  { label: 'Nosotros', href: '/nosotros' },
  { label: 'Cursos y Planes', href: '/cursos' },
  { label: 'Eventos', href: '/eventos' },
  { label: 'Contacto', href: '/contacto' },
] as const;

export const BRANCHES: BranchInfo[] = [
  {
    slug: 'quillacollo',
    name: 'Quillacollo',
    label: 'Sede Principal · Quillacollo',
    city: 'Quillacollo, Bolivia',
    shortAddress: 'C. Héroes del Chaco casi esq. C. Cochabamba, Edif. Shopping Quillacollo 1º Piso',
    address:
      'Media cuadra al sur de la plaza Bolívar sobre la C. Héroes del Chaco casi esq. C. Cochabamba, cerca al teatro Teófilo Vargas, Edificio "Shopping Quillacollo" 1º Piso - Acera este.',
    phones: ['4599255', '63186858'],
    whatsapp: '59163186858',
    schedule: 'Lun–Vie: 08:30–12:30 / 14:30–19:30 · Sáb: 08:30–13:00',
    isPrimary: true,
  },
  {
    slug: 'sacaba',
    name: 'Sacaba',
    label: 'Sucursal Sacaba',
    city: 'Sacaba, Bolivia',
    shortAddress: 'C. Monseñor Alcocer, casi esq. Colón, Edif. Shopping Sacaba 3º y 4º Piso',
    address:
      'Media cuadra al norte de la plaza principal 6 de Agosto, sobre la calle Monseñor Alcocer, casi esq. Colón, cerca a la iglesia San Pedro de Sacaba, Edificio Shopping Sacaba, 3º - 4º Piso, Acera este.',
    phones: ['44661360', '63186858'],
    whatsapp: '59163186858',
    schedule: 'Lun–Vie: 08:30–12:30 / 14:30–19:30 · Sáb: 08:30–13:00',
    isPrimary: false,
  },
  {
    slug: 'tiquipaya',
    name: 'Tiquipaya',
    label: 'Sucursal Tiquipaya',
    city: 'Tiquipaya, Bolivia',
    shortAddress: 'Av. Reducto esq. Pablo James, Edif. La Cumbre Mall 3º y 4º Piso',
    address:
      '2 cuadras al oeste de la plaza principal de Tiquipaya, sobre la Av. Reducto esq. Pablo James, Edificio "La Cumbre Mall" 3er y 4to piso, Acera Oeste.',
    phones: ['72717459'],
    whatsapp: '59172717459',
    schedule: 'Lun–Vie: 08:30–12:30 / 14:30–19:30 · Sáb: 08:30–13:00',
    isPrimary: false,
  },
];
