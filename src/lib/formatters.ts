import { SITE_CONFIG } from '@config/site';

const LOCAL_FALLBACK_IMAGES = {
  plan: '/images/course-styling-scissors.jpg',
  color: '/images/course-colorimetry-hair.jpg',
  event: '/images/event-graduation-gala.jpg',
  excursion: '/images/excursion-masterclass-runway.jpg',
  backstage: '/images/event-fashion-backstage.jpg',
  hero: '/images/hero-editorial-model.jpg',
} as const;

export function formatCurrency(amount: number | null | undefined, symbol = SITE_CONFIG.currency): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '';
  if (amount <= 0) return 'Ingreso Libre';
  return `${symbol} ${new Intl.NumberFormat('es-BO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

export function formatDuration(months: number): string {
  if (!months || months <= 0) return 'Intensivo';
  return months === 1 ? '1 MES' : `${months} MESES`;
}

export function formatDateES(isoDate?: string | null): string {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('es-BO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function resolveMediaImage(
  image: string | null | undefined,
  fallbackType: keyof typeof LOCAL_FALLBACK_IMAGES = 'plan'
): string {
  if (image && image.trim() !== '') {
    return image.trim();
  }
  return LOCAL_FALLBACK_IMAGES[fallbackType];
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D+/g, '');
  const fullNumber = digits.startsWith('591') ? digits : `591${digits}`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(text)}`;
}

export type SocialNetwork = 'facebook' | 'instagram' | 'tiktok' | 'youtube';

export function normalizeSocialUrl(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (trimmed === '') return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return '';
  return `https://${trimmed}`;
}

export function resolveSocialLinks(
  settings?: Record<string, string>
): Record<SocialNetwork, string> {
  const networks: SocialNetwork[] = ['facebook', 'instagram', 'tiktok', 'youtube'];
  const result = {} as Record<SocialNetwork, string>;

  for (const network of networks) {
    const key = `social_${network}`;
    if (settings && Object.prototype.hasOwnProperty.call(settings, key)) {
      result[network] = normalizeSocialUrl(settings[key]);
    } else {
      result[network] = normalizeSocialUrl(SITE_CONFIG.social[network]);
    }
  }

  return result;
}
