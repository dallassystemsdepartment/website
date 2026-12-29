import { SITE_CONFIG } from '@config/site';

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status = 500, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  timeoutMs?: number;
  branch?: string;
  baseUrl?: string;
}

/**
 * Lightweight, dependency-free HTTP client tailored for Yii2 REST endpoints
 * running on shared hosting (with timeout protection and clean JSON parsing).
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const baseUrl = (options.baseUrl ?? SITE_CONFIG.apiBaseUrl).replace(/\/$/, '');
  if (!baseUrl) {
    throw new ApiError('PUBLIC_API_BASE_URL no configurada', 0);
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 6500;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.branch) {
    headers['X-Branch'] = options.branch;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const serverMessage =
        typeof data === 'object' && data !== null && 'message' in data
          ? String((data as { message?: unknown }).message)
          : `Error HTTP ${response.status}`;
      throw new ApiError(serverMessage, response.status, data);
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError('Tiempo de espera agotado al conectar con el servidor.', 408);
    }
    throw new ApiError(
      err instanceof Error ? err.message : 'Error de red al conectar con adminmodernadallas.',
      0
    );
  } finally {
    clearTimeout(timer);
  }
}
