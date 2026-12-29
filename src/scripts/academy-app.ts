import { SITE_CONFIG } from '@config/site';
import { createFallbackHomePayload } from '@data/fallback';
import {
  fetchHomeData,
  fetchLandingData,
  submitAdmissionLead,
  submitContactMessage,
} from '@lib/academy-service';
import {
  buildWhatsAppUrl,
  formatDateES,
  formatDuration,
  resolveMediaImage,
  resolveSocialLinks,
  type SocialNetwork,
} from '@lib/formatters';
import type { AcademyPlan, AcademySlider, BranchSlug, HomePayload } from '@models/academy';

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function readInitialPayload(): HomePayload {
  const scriptEl = document.getElementById('academy-initial-data');
  if (scriptEl?.textContent) {
    try {
      return JSON.parse(scriptEl.textContent) as HomePayload;
    } catch {
      // Fallback below
    }
  }
  return createFallbackHomePayload();
}

function initScrollReveal(): (root?: ParentNode) => void {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      el.classList.add('is-visible');
    });
    return () => {};
  }

  document.documentElement.classList.add('js-ready');

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -36px 0px' }
  );

  const observeElements = (root: ParentNode = document): void => {
    root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-visible)').forEach((el) => {
      observer.observe(el);
    });
  };

  observeElements(document);
  return observeElements;
}

function initParallax(): void {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const ambientNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
  const bgNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax-bg]'));
  if (ambientNodes.length === 0 && bgNodes.length === 0) return;

  let ticking = false;

  const update = () => {
    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;

    ambientNodes.forEach((el) => {
      const speed = Number.parseFloat(el.dataset.parallax || '0.15');
      const offset = Math.round(scrollY * speed * 10) / 10;
      el.style.transform = `translate3d(0, ${offset}px, 0)`;
    });

    bgNodes.forEach((el) => {
      const parent = el.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > viewportHeight + 120) return;
      const speed = Number.parseFloat(el.dataset.parallaxBg || '0.22');
      const progress = rect.top + rect.height / 2 - viewportHeight / 2;
      const offset = Math.round(progress * speed * -10) / 10;
      el.style.transform = `translate3d(0, ${offset}px, 0) scale(1.12)`;
    });

    ticking = false;
  };

  const onScroll = () => {
    if (!ticking) {
      window.requestAnimationFrame(update);
      ticking = true;
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}

function initAcademyApp(): void {
  const observeReveals = initScrollReveal();
  initParallax();

  const body = document.body;
  const apiBase = (body.dataset.apiBase || '').trim();
  const liveSyncEnabled = body.dataset.liveSync !== 'false' && apiBase !== '';

  let state: HomePayload = readInitialPayload();
  let activeCourseFilter = 'todos';
  let activeGalleryFilter = 'todos';
  let activeSearchQuery = '';

  function renderCoursesGrid(plans: AcademyPlan[]): void {
    const grid = document.getElementById('courses-grid');
    if (!grid) return;

    const maxAttr = grid.dataset.maxItems;
    const maxItems = maxAttr ? Number.parseInt(maxAttr, 10) : 0;
    const list = maxItems > 0 ? plans.slice(0, maxItems) : plans;

    if (list.length === 0) return;

    grid.innerHTML = list
      .map((plan, index) => {
        const fallbackType = index % 3 === 1 ? 'color' : index % 3 === 2 ? 'hero' : 'plan';
        const imgSrc = escapeHtml(resolveMediaImage(plan.image, fallbackType));
        const durationText = escapeHtml(plan.durationLabel || formatDuration(plan.durationMonths));

        return `
          <article
            data-reveal="up"
            style="--reveal-delay: ${(index % 3) * 90}ms;"
            data-course-category="${escapeHtml(plan.categoryKey)}"
            data-course-title="${escapeHtml(plan.name.toLowerCase())}"
            data-plan-id="${plan.id}"
            class="course-card card-dynamic group bg-light-surface-container-lowest rounded-2xl border border-light-outline-variant overflow-hidden shadow-sm flex flex-col justify-between"
          >
            <div class="flex flex-col">
              <div class="relative w-full h-64 overflow-hidden bg-light-surface-container-low">
                <img src="${imgSrc}" alt="${escapeHtml(plan.name)}" loading="lazy" class="w-full h-full object-cover object-top img-zoom" />
              </div>
              <div class="p-6 flex flex-col gap-2">
                <h3 class="font-title text-title-lg text-light-on-surface group-hover:text-light-primary transition-colors">${escapeHtml(plan.name)}</h3>
                <p class="font-label text-meta text-light-primary tabular-nums">${escapeHtml(plan.typeLabel)} · ${durationText}</p>
                <p class="font-body text-body-md text-light-on-surface-variant text-pretty">${escapeHtml(plan.description)}</p>
              </div>
            </div>
            <footer class="px-6 py-4 border-t border-light-outline-variant/70 flex items-center justify-between gap-2">
              <button type="button" data-open-syllabus="${plan.id}" class="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm">
                <span>Descubrir Programa</span>
                <span class="material-symbols-outlined text-[18px] arrow-nudge" aria-hidden="true">arrow_forward</span>
              </button>
            </footer>
          </article>
        `;
      })
      .join('');

    observeReveals(grid);
    applyCourseFilters();
  }

  function renderEventsGallery(payload: HomePayload): void {
    const grid = document.getElementById('events-gallery-grid');
    if (!grid) return;

    const items = [
      ...payload.events.map((ev, i) => ({
        title: ev.title,
        description: ev.description,
        badge: ev.typeLabel || 'Evento',
        category: ev.galleryCategory,
        date: ev.date,
        image: resolveMediaImage(
          ev.image,
          ev.galleryCategory === 'excursiones' ? (i % 2 === 0 ? 'backstage' : 'excursion') : 'event'
        ),
      })),
      ...payload.articles
        .filter((a) => !payload.events.some((ev) => ev.title.toLowerCase() === a.title.toLowerCase()))
        .map((art) => ({
          title: art.title,
          description: art.summary,
          badge: art.typeLabel || 'Comunidad',
          category: art.galleryCategory,
          date: art.date,
          image: resolveMediaImage(art.image, art.galleryCategory === 'excursiones' ? 'excursion' : 'event'),
        })),
    ].slice(0, 6);

    if (items.length === 0) return;

    grid.innerHTML = items
      .map((item, idx) => {
        const metaText = `${escapeHtml(item.badge)}${item.date ? ` · ${escapeHtml(formatDateES(item.date))}` : ''}`;
        return `
          <figure data-reveal="up" style="--reveal-delay: ${(idx % 3) * 90}ms;" data-gallery-category="${escapeHtml(item.category)}" data-gallery-title="${escapeHtml(item.title.toLowerCase())}" class="gallery-item card-dynamic group bg-light-surface-container-lowest rounded-2xl border border-light-outline-variant overflow-hidden shadow-sm flex flex-col">
            <div class="relative h-80 overflow-hidden bg-light-surface-container-low">
              <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" class="w-full h-full object-cover img-zoom" />
            </div>
            <figcaption class="p-6 flex flex-col gap-1.5 flex-1">
              <span class="font-label text-meta tabular-nums text-light-primary uppercase">${metaText}</span>
              <h3 class="font-title text-title-lg text-light-on-surface group-hover:text-light-primary transition-colors">${escapeHtml(item.title)}</h3>
              <p class="font-body text-body-md text-light-on-surface-variant text-pretty">${escapeHtml(item.description)}</p>
            </figcaption>
          </figure>
        `;
      })
      .join('');

    observeReveals(grid);
    applyGalleryFilters();
  }

  function applyCourseFilters(): void {
    const cards = document.querySelectorAll<HTMLElement>('.course-card');
    const emptyState = document.getElementById('courses-empty-state');
    const normalizedQuery = normalizeSearchText(activeSearchQuery);
    let visibleCount = 0;

    cards.forEach((card) => {
      const cat = card.dataset.courseCategory || '';
      const title = normalizeSearchText(card.dataset.courseTitle || '');
      const text = normalizeSearchText(card.textContent || '');

      const matchesCategory = activeCourseFilter === 'todos' || cat === activeCourseFilter;
      const matchesSearch =
        normalizedQuery === '' ||
        title.includes(normalizedQuery) ||
        text.includes(normalizedQuery);

      if (matchesCategory && matchesSearch) {
        card.removeAttribute('hidden');
        visibleCount += 1;
      } else {
        card.setAttribute('hidden', '');
      }
    });

    if (emptyState) {
      if (visibleCount === 0 && cards.length > 0) {
        emptyState.removeAttribute('hidden');
      } else {
        emptyState.setAttribute('hidden', '');
      }
    }
  }

  function applyGalleryFilters(): void {
    const items = document.querySelectorAll<HTMLElement>('.gallery-item');
    const normalizedQuery = normalizeSearchText(activeSearchQuery);
    items.forEach((item) => {
      const cat = item.dataset.galleryCategory || '';
      const title = normalizeSearchText(item.dataset.galleryTitle || '');
      const text = normalizeSearchText(item.textContent || '');
      const matchesCat = activeGalleryFilter === 'todos' || cat === activeGalleryFilter;
      const matchesSearch =
        normalizedQuery === '' ||
        title.includes(normalizedQuery) ||
        text.includes(normalizedQuery);

      if (matchesCat && matchesSearch) {
        item.removeAttribute('hidden');
      } else {
        item.setAttribute('hidden', '');
      }
    });
  }

  function updateSocialLinks(settings?: Record<string, string>): void {
    const links = resolveSocialLinks(settings);
    document.querySelectorAll<HTMLAnchorElement>('[data-social-link]').forEach((anchor) => {
      const network = anchor.dataset.socialLink as SocialNetwork | undefined;
      if (!network) return;
      const url = links[network];
      if (url) {
        anchor.href = url;
        anchor.removeAttribute('hidden');
      } else {
        anchor.href = '#';
        anchor.setAttribute('hidden', '');
      }
    });
  }

  // --- Hero Auto-Advancing Slider (Directional Slide + Zoom + Copy Motion) ---
  const heroSection = document.getElementById('inicio');
  const heroCopyStageEl = document.getElementById('hero-copy-stage');
  const heroTitleEl = document.getElementById('hero-title');
  const heroSubtitleEl = document.getElementById('hero-subtitle');
  const heroStageEl = document.getElementById('hero-slides-stage');
  const heroControlsEl = document.getElementById('hero-slider-controls');
  const heroDotsEl = document.getElementById('hero-slider-dots');
  const heroPrevBtn = document.getElementById('hero-prev-btn');
  const heroNextBtn = document.getElementById('hero-next-btn');

  let heroSlides: AcademySlider[] = Array.isArray(state.sliders) ? state.sliders : [];
  let currentSlideIdx = 0;
  let heroTimer: number | null = null;
  let heroPaused = false;
  const HERO_INTERVAL_MS = 5000;

  function renderHeroHeadline(rawTitle: string): string {
    const clean = (rawTitle || 'Domina el Futuro de la Estética y Alta Peluquería').trim();
    const words = clean.split(/\s+/);
    if (words.length <= 2) {
      return `<span class="text-brand-crimson">${escapeHtml(clean)}</span>`;
    }
    const lead = words.slice(0, -2).join(' ');
    const accent = words.slice(-2).join(' ');
    return `${escapeHtml(lead)} <span class="text-brand-crimson">${escapeHtml(accent)}</span>`;
  }

  function animateHeroCopy(direction: 'next' | 'prev'): void {
    if (!heroCopyStageEl) return;
    heroCopyStageEl.classList.remove('hero-copy-in-next', 'hero-copy-in-prev');
    void heroCopyStageEl.offsetWidth;
    heroCopyStageEl.classList.add(direction === 'prev' ? 'hero-copy-in-prev' : 'hero-copy-in-next');
  }

  function showHeroSlide(
    index: number,
    options: { direction?: 'next' | 'prev'; animate?: boolean } = {}
  ): void {
    if (heroSlides.length === 0) return;
    const prevIdx = currentSlideIdx;
    const nextIdx = ((index % heroSlides.length) + heroSlides.length) % heroSlides.length;
    const direction = options.direction ?? (nextIdx < prevIdx ? 'prev' : 'next');
    const shouldAnimate = options.animate ?? true;
    currentSlideIdx = nextIdx;
    const active = heroSlides[currentSlideIdx];

    if (heroTitleEl && active.title) {
      heroTitleEl.innerHTML = renderHeroHeadline(active.title);
    }
    if (heroSubtitleEl && active.description) {
      heroSubtitleEl.textContent = active.description;
    }
    if (shouldAnimate && prevIdx !== nextIdx) {
      animateHeroCopy(direction);
    }

    const images = heroStageEl
      ? Array.from(heroStageEl.querySelectorAll<HTMLImageElement>('[data-hero-slide-img]'))
      : [];

    images.forEach((img, idx) => {
      img.classList.remove(
        'is-active',
        'is-entering-next',
        'is-entering-prev',
        'is-exiting-next',
        'is-exiting-prev'
      );

      if (idx === nextIdx) {
        img.classList.remove('pointer-events-none');
        if (shouldAnimate && prevIdx !== nextIdx) {
          img.classList.add(direction === 'prev' ? 'is-entering-prev' : 'is-entering-next');
          void img.offsetWidth;
          img.classList.remove('is-entering-next', 'is-entering-prev');
        }
        img.classList.add('is-active');
      } else if (shouldAnimate && idx === prevIdx && prevIdx !== nextIdx) {
        img.classList.add('pointer-events-none');
        img.classList.add(direction === 'prev' ? 'is-exiting-prev' : 'is-exiting-next');
      } else {
        img.classList.add('pointer-events-none');
      }
    });

    heroDotsEl?.querySelectorAll<HTMLButtonElement>('[data-hero-dot]').forEach((dot, idx) => {
      const isCurrent = idx === currentSlideIdx;
      dot.setAttribute('aria-selected', String(isCurrent));
      dot.className = isCurrent
        ? 'relative h-2.5 w-8 rounded-full overflow-hidden bg-light-outline-variant/70 transition-all duration-300'
        : 'relative h-2.5 w-2.5 rounded-full overflow-hidden bg-light-outline-variant hover:bg-light-outline transition-all duration-300';
      dot.innerHTML = isCurrent
        ? '<span class="hero-dot-progress absolute inset-0 rounded-full bg-light-primary block"></span>'
        : '';
    });
  }

  function stopHeroAutoplay(): void {
    if (heroTimer !== null) {
      window.clearInterval(heroTimer);
      heroTimer = null;
    }
  }

  function startHeroAutoplay(): void {
    stopHeroAutoplay();
    heroSection?.classList.toggle('hero-slider-paused', heroPaused || document.hidden);
    if (heroSlides.length <= 1 || heroPaused || document.hidden) return;
    heroTimer = window.setInterval(() => {
      showHeroSlide(currentSlideIdx + 1, { direction: 'next', animate: true });
    }, HERO_INTERVAL_MS);
  }

  function mountHeroSlides(slides: AcademySlider[]): void {
    if (!heroStageEl || slides.length === 0) return;
    heroSlides = slides;
    currentSlideIdx = 0;

    heroStageEl.innerHTML = slides
      .map((item, idx) => {
        const src = escapeHtml(resolveMediaImage(item.image, 'hero'));
        const alt = escapeHtml(item.title || 'Academia Moderna Dallas');
        const activeClasses = idx === 0 ? 'is-active' : 'pointer-events-none';
        return `<img ${idx === 0 ? 'id="hero-editorial-img"' : ''} data-hero-slide-img="${idx}" src="${src}" alt="${alt}" width="760" height="920" loading="${idx === 0 ? 'eager' : 'lazy'}" class="hero-slide-img absolute inset-0 w-full h-full object-cover object-top ${activeClasses}" />`;
      })
      .join('');

    if (heroDotsEl) {
      heroDotsEl.innerHTML = slides
        .map(
          (item, idx) =>
            `<button type="button" role="tab" data-hero-dot="${idx}" aria-selected="${idx === 0}" aria-label="Ver slide ${idx + 1}: ${escapeHtml(item.title)}" class="relative h-2.5 ${idx === 0 ? 'w-8 bg-light-outline-variant/70' : 'w-2.5 bg-light-outline-variant hover:bg-light-outline'} rounded-full overflow-hidden transition-all duration-300">${idx === 0 ? '<span class="hero-dot-progress absolute inset-0 rounded-full bg-light-primary block"></span>' : ''}</button>`
        )
        .join('');
    }

    if (heroControlsEl) {
      if (slides.length > 1) {
        heroControlsEl.removeAttribute('hidden');
      } else {
        heroControlsEl.setAttribute('hidden', '');
      }
    }

    showHeroSlide(0, { animate: false });
    startHeroAutoplay();
  }

  if (heroStageEl && heroSlides.length > 0) {
    heroPrevBtn?.addEventListener('click', () => {
      showHeroSlide(currentSlideIdx - 1, { direction: 'prev', animate: true });
      startHeroAutoplay();
    });

    heroNextBtn?.addEventListener('click', () => {
      showHeroSlide(currentSlideIdx + 1, { direction: 'next', animate: true });
      startHeroAutoplay();
    });

    heroDotsEl?.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-hero-dot]');
      if (!target?.dataset.heroDot) return;
      const idx = Number.parseInt(target.dataset.heroDot, 10);
      if (!Number.isNaN(idx) && idx !== currentSlideIdx) {
        showHeroSlide(idx, { direction: idx < currentSlideIdx ? 'prev' : 'next', animate: true });
        startHeroAutoplay();
      }
    });

    heroSection?.addEventListener('mouseenter', () => {
      heroPaused = true;
      heroSection.classList.add('hero-slider-paused');
      stopHeroAutoplay();
    });

    heroSection?.addEventListener('mouseleave', () => {
      heroPaused = false;
      heroSection.classList.remove('hero-slider-paused');
      startHeroAutoplay();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        heroSection?.classList.add('hero-slider-paused');
        stopHeroAutoplay();
      } else {
        heroSection?.classList.remove('hero-slider-paused');
        startHeroAutoplay();
      }
    });

    startHeroAutoplay();
  }

  async function syncLiveContent(): Promise<void> {
    if (!liveSyncEnabled) return;

    const freshPayload = await fetchHomeData({ useClientCache: true, timeoutMs: 5000 });
    if (freshPayload.source === 'api') {
      state = freshPayload;
      if (freshPayload.sliders.length > 0) {
        mountHeroSlides(freshPayload.sliders);
      }
      if (freshPayload.plans.length > 0) {
        renderCoursesGrid(freshPayload.plans);
      }
      if (freshPayload.events.length > 0 || freshPayload.articles.length > 0) {
        renderEventsGallery(freshPayload);
      }
      if (freshPayload.settings) {
        updateSocialLinks(freshPayload.settings);
      }
      if (searchBar && !searchBar.hasAttribute('hidden')) {
        renderSearchResults(searchInput?.value || '');
      }
    }
  }

  // --- Navigation: Live Search & Mobile Drawer ---
  const searchBtn = document.getElementById('toggle-search-btn');
  const closeSearchBtn = document.getElementById('close-search-btn');
  const searchBar = document.getElementById('quick-search-bar');
  const searchInput = document.getElementById('program-search-input') as HTMLInputElement | null;
  const searchResultsEl = document.getElementById('quick-search-results');
  const mobileMenuBtn = document.getElementById('toggle-mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-nav-drawer');

  interface QuickSearchItem {
    kind: 'course' | 'event' | 'page';
    id?: number;
    title: string;
    subtitle: string;
    image?: string;
    href?: string;
    sectionId?: string;
    searchBlob: string;
  }

  let highlightedResultIdx = -1;

  function buildSearchIndex(): QuickSearchItem[] {
    const items: QuickSearchItem[] = [];

    state.plans.forEach((plan, index) => {
      const fallbackType = index % 3 === 1 ? 'color' : index % 3 === 2 ? 'hero' : 'plan';
      const duration = plan.durationLabel || formatDuration(plan.durationMonths);
      items.push({
        kind: 'course',
        id: plan.id,
        title: plan.name,
        subtitle: `${plan.typeLabel} · ${duration}`,
        image: resolveMediaImage(plan.image, fallbackType),
        sectionId: 'cursos',
        searchBlob: normalizeSearchText(
          `${plan.name} ${plan.shortName} ${plan.description} ${plan.typeLabel} ${plan.categoryKey} ${duration} curso programa carrera`
        ),
      });
    });

    state.events.forEach((ev, index) => {
      const fallbackType =
        ev.galleryCategory === 'excursiones' ? (index % 2 === 0 ? 'backstage' : 'excursion') : 'event';
      const dateStr = ev.date ? ` · ${formatDateES(ev.date)}` : '';
      items.push({
        kind: 'event',
        id: ev.id,
        title: ev.title,
        subtitle: `${ev.typeLabel || 'Evento'}${dateStr}`,
        image: resolveMediaImage(ev.image, fallbackType),
        href: '/eventos',
        sectionId: 'eventos',
        searchBlob: normalizeSearchText(
          `${ev.title} ${ev.description} ${ev.typeLabel} ${ev.galleryCategory} evento galeria`
        ),
      });
    });

    state.branches.forEach((branch) => {
      items.push({
        kind: 'page',
        title: `Sede ${branch.name}`,
        subtitle: branch.shortAddress,
        href: '/contacto',
        sectionId: 'nosotros',
        searchBlob: normalizeSearchText(
          `sede sucursal ${branch.name} ${branch.label} ${branch.address} ${branch.phones.join(' ')} direccion telefono ubicacion`
        ),
      });
    });

    const quickPages: QuickSearchItem[] = [
      {
        kind: 'page',
        title: 'Inscripciones y Postulación',
        subtitle: 'Reserva tu cupo en el programa de tu interés',
        href: '/inscripciones',
        searchBlob: normalizeSearchText('inscripciones inscribirse postular matricula cupo landing admisiones'),
      },
      {
        kind: 'page',
        title: 'Contacto y Sedes',
        subtitle: 'Formulario de contacto, teléfonos y direcciones',
        href: '/contacto',
        searchBlob: normalizeSearchText('contacto mensaje formulario whatsapp telefono ubicacion sedes'),
      },
      {
        kind: 'page',
        title: 'Nosotros y Docentes',
        subtitle: 'Trayectoria, misión, visión y equipo académico',
        href: '/nosotros',
        searchBlob: normalizeSearchText('nosotros academia mision vision docentes historia institucional'),
      },
    ];

    return [...items, ...quickPages];
  }

  function closeSearchBar(clearQuery = false): void {
    searchBar?.setAttribute('hidden', '');
    searchBtn?.setAttribute('aria-expanded', 'false');
    highlightedResultIdx = -1;
    if (clearQuery && searchInput) {
      searchInput.value = '';
      activeSearchQuery = '';
      searchResultsEl?.setAttribute('hidden', '');
      applyCourseFilters();
      applyGalleryFilters();
    }
  }

  function updateResultHighlight(): void {
    const options = searchResultsEl?.querySelectorAll<HTMLElement>('[data-search-option]');
    if (!options) return;
    options.forEach((el, idx) => {
      const active = idx === highlightedResultIdx;
      el.setAttribute('aria-selected', String(active));
      el.classList.toggle('bg-light-secondary-container/70', active);
    });
  }

  function renderSearchResults(rawQuery: string): void {
    if (!searchResultsEl) return;
    const query = normalizeSearchText(rawQuery);
    highlightedResultIdx = -1;

    if (!query) {
      const quickCourses = buildSearchIndex()
        .filter((item) => item.kind === 'course')
        .slice(0, 4);
      if (quickCourses.length === 0) {
        searchResultsEl.setAttribute('hidden', '');
        return;
      }
      searchResultsEl.innerHTML = `
        <span class="px-3 pt-1.5 pb-1 font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
          Programas populares
        </span>
        ${quickCourses
          .map(
            (item) => `
              <button
                type="button"
                role="option"
                aria-selected="false"
                data-search-option
                data-search-kind="course"
                data-search-id="${item.id ?? ''}"
                class="w-full text-left flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-light-surface-container-low transition-colors"
              >
                <img src="${escapeHtml(item.image || '')}" alt="" class="w-10 h-10 rounded-lg object-cover shrink-0 bg-light-surface-container-low" />
                <span class="min-w-0 flex-1">
                  <span class="block font-title text-sm text-light-on-surface truncate">${escapeHtml(item.title)}</span>
                  <span class="block font-body text-xs text-light-on-surface-variant truncate">${escapeHtml(item.subtitle)}</span>
                </span>
                <span class="material-symbols-outlined text-[18px] text-light-primary shrink-0" aria-hidden="true">arrow_forward</span>
              </button>
            `
          )
          .join('')}
      `;
      searchResultsEl.removeAttribute('hidden');
      return;
    }

    const terms = query.split(/\s+/).filter(Boolean);
    const matches = buildSearchIndex()
      .filter((item) => terms.every((t) => item.searchBlob.includes(t)))
      .slice(0, 8);

    if (matches.length === 0) {
      searchResultsEl.innerHTML = `
        <div class="px-3 py-4 text-center flex flex-col items-center gap-2">
          <p class="font-body text-body-md text-light-on-surface-variant">
            No encontramos resultados para "<strong class="text-light-on-surface">${escapeHtml(rawQuery.trim())}</strong>".
          </p>
          <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
            <a href="/cursos" class="px-3.5 py-1.5 rounded-full bg-light-surface-container-low font-label text-label-sm text-light-primary hover:underline">
              Ver todos los cursos
            </a>
            <a href="/contacto" class="px-3.5 py-1.5 rounded-full bg-light-surface-container-low font-label text-label-sm text-light-primary hover:underline">
              Contactarnos
            </a>
          </div>
        </div>
      `;
      searchResultsEl.removeAttribute('hidden');
      return;
    }

    const groupLabel = (kind: QuickSearchItem['kind']) =>
      kind === 'course' ? 'Programa' : kind === 'event' ? 'Evento' : 'Sección';

    searchResultsEl.innerHTML = matches
      .map(
        (item) => `
          <button
            type="button"
            role="option"
            aria-selected="false"
            data-search-option
            data-search-kind="${item.kind}"
            data-search-id="${item.id ?? ''}"
            data-search-href="${escapeHtml(item.href || '')}"
            data-search-section="${escapeHtml(item.sectionId || '')}"
            class="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-light-surface-container-low transition-colors"
          >
            ${
              item.image
                ? `<img src="${escapeHtml(item.image)}" alt="" class="w-11 h-11 rounded-lg object-cover shrink-0 bg-light-surface-container-low" />`
                : `<span class="w-11 h-11 rounded-lg bg-light-secondary-container text-light-primary inline-flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-[20px]" aria-hidden="true">${item.sectionId === 'nosotros' ? 'location_on' : 'arrow_forward'}</span></span>`
            }
            <span class="min-w-0 flex-1">
              <span class="block font-title text-sm text-light-on-surface truncate">${escapeHtml(item.title)}</span>
              <span class="block font-body text-xs text-light-on-surface-variant truncate">${escapeHtml(item.subtitle)}</span>
            </span>
            <span class="font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant shrink-0">
              ${groupLabel(item.kind)}
            </span>
          </button>
        `
      )
      .join('');

    searchResultsEl.removeAttribute('hidden');
  }

  function activateSearchOption(optionEl: HTMLElement): void {
    const kind = optionEl.dataset.searchKind;
    const idStr = optionEl.dataset.searchId;
    const href = optionEl.dataset.searchHref;
    const sectionId = optionEl.dataset.searchSection;

    if (kind === 'course' && idStr) {
      const id = Number.parseInt(idStr, 10);
      closeSearchBar(false);
      if (!Number.isNaN(id)) {
        openSyllabusModal(id);
      }
      return;
    }

    if (sectionId) {
      const sectionEl = document.getElementById(sectionId);
      if (sectionEl) {
        closeSearchBar(false);
        sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    if (href) {
      window.location.href = href;
    }
  }

  searchBtn?.addEventListener('click', () => {
    if (!searchBar) return;
    const isHidden = searchBar.hasAttribute('hidden');
    if (isHidden) {
      searchBar.removeAttribute('hidden');
      searchBtn.setAttribute('aria-expanded', 'true');
      renderSearchResults(searchInput?.value || '');
      searchInput?.focus();
    } else {
      closeSearchBar(false);
    }
  });

  closeSearchBtn?.addEventListener('click', () => {
    closeSearchBar(true);
  });

  searchInput?.addEventListener('input', () => {
    activeSearchQuery = searchInput.value.trim().toLowerCase();
    applyCourseFilters();
    applyGalleryFilters();
    renderSearchResults(searchInput.value);
  });

  searchInput?.addEventListener('keydown', (event) => {
    const options = searchResultsEl?.querySelectorAll<HTMLElement>('[data-search-option]');
    if (!options || options.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      highlightedResultIdx = (highlightedResultIdx + 1) % options.length;
      updateResultHighlight();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      highlightedResultIdx = highlightedResultIdx <= 0 ? options.length - 1 : highlightedResultIdx - 1;
      updateResultHighlight();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = options[highlightedResultIdx >= 0 ? highlightedResultIdx : 0];
      if (chosen) activateSearchOption(chosen);
    }
  });

  searchResultsEl?.addEventListener('click', (event) => {
    const optionEl = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-search-option]');
    if (optionEl) {
      activateSearchOption(optionEl);
    }
  });

  document.addEventListener('click', (event) => {
    if (!searchBar || searchBar.hasAttribute('hidden')) return;
    const target = event.target as Node | null;
    if (target && !searchBar.contains(target) && !searchBtn?.contains(target)) {
      closeSearchBar(false);
    }
  });

  mobileMenuBtn?.addEventListener('click', () => {
    if (!mobileDrawer) return;
    const isHidden = mobileDrawer.hasAttribute('hidden');
    if (isHidden) {
      mobileDrawer.removeAttribute('hidden');
      mobileMenuBtn.setAttribute('aria-expanded', 'true');
    } else {
      mobileDrawer.setAttribute('hidden', '');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // --- Course & Gallery Filters ---
  const courseFilterButtons = document.querySelectorAll<HTMLButtonElement>('.course-filter-btn');
  courseFilterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCourseFilter = btn.dataset.courseFilter || 'todos';
      courseFilterButtons.forEach((b) => {
        const selected = b === btn;
        b.setAttribute('aria-selected', String(selected));
        b.className = selected
          ? 'course-filter-btn btn-dynamic px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg'
          : 'course-filter-btn btn-dynamic px-4 py-2 rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg hover:border-light-primary hover:text-light-primary';
      });
      applyCourseFilters();
    });
  });

  const galleryFilterButtons = document.querySelectorAll<HTMLButtonElement>('.gallery-filter-btn');
  galleryFilterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeGalleryFilter = btn.dataset.galleryFilter || 'todos';
      galleryFilterButtons.forEach((b) => {
        const selected = b === btn;
        b.setAttribute('aria-selected', String(selected));
        b.className = selected
          ? 'gallery-filter-btn btn-dynamic px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg'
          : 'gallery-filter-btn btn-dynamic px-4 py-2 rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg hover:border-light-primary hover:text-light-primary';
      });
      applyGalleryFilters();
    });
  });

  // --- Program Showcase Modal (Photo-first, No Modules / No Hours) ---
  const syllabusModal = document.getElementById('syllabus-modal');
  const syllabusCoverImg = document.getElementById('syllabus-cover-img') as HTMLImageElement | null;
  const syllabusDuration = document.getElementById('syllabus-duration');
  const syllabusTitle = document.getElementById('syllabus-title');
  const syllabusDesc = document.getElementById('syllabus-desc');
  const syllabusPhotoStrip = document.getElementById('syllabus-photo-strip');
  const syllabusEnrollLink = document.getElementById('syllabus-enroll-link') as HTMLAnchorElement | null;

  function closeSyllabusModal(): void {
    syllabusModal?.setAttribute('hidden', '');
    document.body.style.overflow = '';
  }

  function openSyllabusModal(planId: number): void {
    const planIndex = state.plans.findIndex((p) => p.id === planId);
    const plan = planIndex >= 0 ? state.plans[planIndex] : undefined;
    if (!plan || !syllabusModal) return;

    const fallbackType = planIndex % 3 === 1 ? 'color' : planIndex % 3 === 2 ? 'hero' : 'plan';
    if (syllabusCoverImg) {
      syllabusCoverImg.src = resolveMediaImage(plan.image, fallbackType);
      syllabusCoverImg.alt = plan.name;
    }

    if (syllabusDuration) {
      syllabusDuration.textContent = `${plan.durationLabel || formatDuration(plan.durationMonths)} · ${plan.typeLabel.toUpperCase()}`;
    }
    if (syllabusTitle) syllabusTitle.textContent = plan.name;
    if (syllabusDesc) syllabusDesc.textContent = plan.description;

    if (syllabusPhotoStrip) {
      const dynamicPhotos = state.events
        .flatMap((ev) => [
          ...(ev.image ? [{ url: ev.image, alt: ev.title }] : []),
          ...ev.photos.map((ph) => ({ url: ph.url, alt: ph.description || ev.title })),
        ])
        .filter((ph, idx, arr) => ph.url && arr.findIndex((x) => x.url === ph.url) === idx)
        .slice(0, 3);

      const fallbackPhotos = [
        { url: '/images/event-fashion-backstage.jpg', alt: 'Prácticas editoriales en Moderna Dallas' },
        { url: '/images/excursion-masterclass-runway.jpg', alt: 'Masterclasses y formación práctica en vivo' },
        { url: '/images/event-graduation-gala.jpg', alt: 'Gala de graduación y pasarela de egresados' },
      ];

      const gallery = dynamicPhotos.length >= 3 ? dynamicPhotos : fallbackPhotos;
      syllabusPhotoStrip.innerHTML = gallery
        .map(
          (photo) => `
            <div class="h-24 sm:h-28 rounded-xl overflow-hidden bg-light-surface-container-low border border-light-outline-variant/60">
              <img src="${escapeHtml(photo.url)}" alt="${escapeHtml(photo.alt)}" loading="lazy" class="w-full h-full object-cover" />
            </div>
          `
        )
        .join('');
    }

    if (syllabusEnrollLink) {
      const waPhone = state.settings?.whatsapp_principal || SITE_CONFIG.whatsappNumber;
      syllabusEnrollLink.href = buildWhatsAppUrl(
        waPhone,
        `Hola Moderna Dallas, deseo información e inscripción para el programa: ${plan.name}.`
      );
    }

    syllabusModal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
  }

  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const trigger = target?.closest<HTMLElement>('[data-open-syllabus]');
    if (trigger?.dataset.openSyllabus) {
      const id = Number.parseInt(trigger.dataset.openSyllabus, 10);
      if (!Number.isNaN(id)) {
        openSyllabusModal(id);
      }
    }
  });

  document.getElementById('close-syllabus-btn')?.addEventListener('click', closeSyllabusModal);
  document.getElementById('syllabus-dismiss-btn')?.addEventListener('click', closeSyllabusModal);
  syllabusModal?.addEventListener('click', (event) => {
    if (event.target === syllabusModal) closeSyllabusModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeSyllabusModal();
      closeSearchBar(false);
      mobileDrawer?.setAttribute('hidden', '');
      mobileMenuBtn?.setAttribute('aria-expanded', 'false');
    }
  });

  // --- Contact Message Form (/contacto -> contact_messages) ---
  const contactForm = document.getElementById('contact-lead-form') as HTMLFormElement | null;
  const contactFeedback = document.getElementById('contact-form-feedback');
  const contactSubmitBtn = document.getElementById('contact-submit-btn') as HTMLButtonElement | null;
  const contactSubmitLabel = document.getElementById('contact-submit-label');

  function showContactFeedback(type: 'success' | 'error', message: string): void {
    if (!contactFeedback) return;
    contactFeedback.textContent = message;
    contactFeedback.setAttribute('role', type === 'error' ? 'alert' : 'status');
    contactFeedback.className =
      type === 'success'
        ? 'mb-5 rounded-xl px-4 py-3 font-body text-body-md bg-emerald-50 border border-emerald-200 text-emerald-900'
        : 'mb-5 rounded-xl px-4 py-3 font-body text-body-md bg-light-error-container border border-light-error/30 text-light-on-error-container';
    contactFeedback.removeAttribute('hidden');
  }

  contactForm?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const nombre = String(formData.get('nombre') ?? '').trim();
    const celular = String(formData.get('celular') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim();
    const mensaje = String(formData.get('observacion') ?? '').trim();
    const website = String(formData.get('website') ?? '').trim();

    if (nombre.length < 3) {
      showContactFeedback('error', 'Por favor ingresa tu nombre completo (mínimo 3 caracteres).');
      (document.getElementById('contact-nombre') as HTMLInputElement | null)?.focus();
      return;
    }
    if (celular.length < 7) {
      showContactFeedback('error', 'Por favor ingresa un número de celular o WhatsApp válido.');
      (document.getElementById('contact-celular') as HTMLInputElement | null)?.focus();
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showContactFeedback('error', 'Por favor ingresa un correo electrónico válido.');
      (document.getElementById('contact-email') as HTMLInputElement | null)?.focus();
      return;
    }
    if (mensaje.length < 5) {
      showContactFeedback('error', 'Por favor escribe tu mensaje o consulta (mínimo 5 caracteres).');
      (document.getElementById('contact-mensaje') as HTMLTextAreaElement | null)?.focus();
      return;
    }

    if (contactSubmitBtn) contactSubmitBtn.disabled = true;
    if (contactSubmitLabel) contactSubmitLabel.textContent = 'Enviando...';
    contactFeedback?.setAttribute('hidden', '');

    try {
      const response = await submitContactMessage({
        nombre,
        celular,
        email: email || undefined,
        mensaje,
        website: website || undefined,
      });
      showContactFeedback(
        'success',
        response.message || '¡Mensaje enviado! Nuestro equipo te responderá muy pronto.'
      );
      contactForm.reset();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No pudimos enviar tu mensaje en este momento. Intenta nuevamente o escríbenos por WhatsApp.';
      showContactFeedback('error', message);
    } finally {
      if (contactSubmitBtn) contactSubmitBtn.disabled = false;
      if (contactSubmitLabel) contactSubmitLabel.textContent = 'Enviar Mensaje';
    }
  });

  // --- Student Enrollment Landing Page (/inscripciones -> website_leads) ---
  const landingForm = document.getElementById('landing-lead-form') as HTMLFormElement | null;
  const landingFeedback = document.getElementById('landing-form-feedback');
  const landingSubmitBtn = document.getElementById('landing-submit-btn') as HTMLButtonElement | null;
  const landingSubmitLabel = document.getElementById('landing-submit-label');
  const landingCourseSelect = document.getElementById('landing-course-select') as HTMLSelectElement | null;

  function showLandingFeedback(type: 'success' | 'error', message: string): void {
    if (!landingFeedback) return;
    landingFeedback.textContent = message;
    landingFeedback.setAttribute('role', type === 'error' ? 'alert' : 'status');
    landingFeedback.className =
      type === 'success'
        ? 'mb-5 rounded-xl px-4 py-3.5 font-body text-body-md bg-emerald-50 border border-emerald-200 text-emerald-900'
        : 'mb-5 rounded-xl px-4 py-3.5 font-body text-body-md bg-light-error-container border border-light-error/30 text-light-on-error-container';
    landingFeedback.removeAttribute('hidden');
  }

  document.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-select-landing-course]');
    if (!btn?.dataset.selectLandingCourse || !landingCourseSelect) return;
    const courseName = btn.dataset.selectLandingCourse;
    landingCourseSelect.value = courseName;
    const formCard = document.getElementById('landing-form-card');
    formCard?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      (document.getElementById('landing-nombre') as HTMLInputElement | null)?.focus();
    }, 450);
  });

  landingForm?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const formData = new FormData(landingForm);
    const programa = String(formData.get('programa') ?? '').trim();
    const sucursal = (String(formData.get('sucursal') ?? 'quillacollo').trim() || 'quillacollo') as BranchSlug;
    const turno_preferido = String(formData.get('turno_preferido') ?? 'Por definir').trim();
    const nombre = String(formData.get('nombre') ?? '').trim();
    const celular = String(formData.get('celular') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim();
    const observacion = String(formData.get('observacion') ?? '').trim();
    const website = String(formData.get('website') ?? '').trim();

    if (!programa) {
      showLandingFeedback('error', 'Por favor selecciona el curso o plan que te interesa.');
      landingCourseSelect?.focus();
      return;
    }
    if (nombre.length < 3) {
      showLandingFeedback('error', 'Por favor ingresa tu nombre completo (mínimo 3 caracteres).');
      (document.getElementById('landing-nombre') as HTMLInputElement | null)?.focus();
      return;
    }
    if (celular.length < 7) {
      showLandingFeedback('error', 'Por favor ingresa tu número de celular o WhatsApp.');
      (document.getElementById('landing-celular') as HTMLInputElement | null)?.focus();
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showLandingFeedback('error', 'Por favor ingresa un correo electrónico válido.');
      (document.getElementById('landing-email') as HTMLInputElement | null)?.focus();
      return;
    }

    const selectedOpt = landingCourseSelect?.selectedOptions[0];
    const rawPlanId = selectedOpt?.dataset.planId;
    const planId = rawPlanId && /^\d+$/.test(rawPlanId) ? Number.parseInt(rawPlanId, 10) : null;
    const originalBtnText = landingSubmitLabel?.textContent || 'Solicitar Mi Cupo Ahora';

    if (landingSubmitBtn) landingSubmitBtn.disabled = true;
    if (landingSubmitLabel) landingSubmitLabel.textContent = 'Registrando solicitud...';
    landingFeedback?.setAttribute('hidden', '');

    try {
      const response = await submitAdmissionLead({
        sucursal,
        origen: 'landing_page',
        nombre,
        celular,
        email: email || undefined,
        plan_id: planId,
        programa,
        turno_preferido,
        observacion: observacion || undefined,
        website: website || undefined,
      });
      showLandingFeedback(
        'success',
        response.message || '¡Cupo solicitado! Un asesor de admisiones te contactará hoy mismo.'
      );
      landingForm.reset();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No pudimos registrar tu solicitud en este momento. Intenta nuevamente o escríbenos por WhatsApp.';
      showLandingFeedback('error', message);
    } finally {
      if (landingSubmitBtn) landingSubmitBtn.disabled = false;
      if (landingSubmitLabel) landingSubmitLabel.textContent = originalBtnText;
    }
  });

  async function syncLandingContent(): Promise<void> {
    if (!liveSyncEnabled || !landingForm) return;
    const fresh = await fetchLandingData({ timeoutMs: 5000 });
    if (fresh.source !== 'api') return;

    const { config, courses } = fresh;
    const setText = (id: string, value?: string | null) => {
      const el = document.getElementById(id);
      if (el && value) el.textContent = value;
    };

    setText('landing-badge', config.badge_texto);
    setText('landing-title', config.titulo);
    setText('landing-subtitle', config.subtitulo);
    setText('landing-urgency-text', config.urgencia_texto);
    setText('landing-form-title', config.form_titulo);
    setText('landing-form-subtitle', config.form_subtitulo);
    setText('landing-submit-label', config.cta_texto);

    const heroImg = document.getElementById('landing-hero-img') as HTMLImageElement | null;
    if (heroImg && config.hero_imagen_url) {
      heroImg.src = resolveMediaImage(config.hero_imagen_url, 'hero');
    }

    const urgencyPill = document.getElementById('landing-urgency-pill');
    if (urgencyPill) {
      if (config.badge_texto || config.urgencia_texto) urgencyPill.removeAttribute('hidden');
      else urgencyPill.setAttribute('hidden', '');
    }

    if (landingCourseSelect && courses.length > 0) {
      const currentVal = landingCourseSelect.value;
      landingCourseSelect.innerHTML = [
        '<option value="">Selecciona un programa...</option>',
        ...courses.map(
          (p) =>
            `<option value="${escapeHtml(p.name)}" data-plan-id="${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.durationLabel || formatDuration(p.durationMonths))})</option>`
        ),
      ].join('');
      if (currentVal) landingCourseSelect.value = currentVal;
    }

    const benefitsGrid = document.getElementById('landing-benefits-grid');
    if (benefitsGrid && config.beneficios_json.length > 0) {
      benefitsGrid.innerHTML = config.beneficios_json
        .map(
          (b) => `
            <article class="card-dynamic bg-light-surface-container-lowest rounded-2xl border border-light-outline-variant p-6 shadow-sm flex flex-col gap-2">
              <h3 class="font-title text-title-md text-light-on-surface">${escapeHtml(b.titulo)}</h3>
              <p class="font-body text-body-md text-light-on-surface-variant text-pretty">${escapeHtml(b.descripcion)}</p>
            </article>
          `
        )
        .join('');
    }

    const galleryGrid = document.getElementById('landing-gallery-grid');
    if (galleryGrid && config.galeria_json.length > 0) {
      galleryGrid.innerHTML = config.galeria_json
        .map(
          (ph) => `
            <figure class="card-dynamic group rounded-2xl overflow-hidden bg-light-surface-container-lowest border border-light-outline-variant shadow-sm flex flex-col">
              <div class="h-60 overflow-hidden bg-light-surface-container-low">
                <img src="${escapeHtml(resolveMediaImage(ph.imagen_url, 'event'))}" alt="${escapeHtml(ph.caption || 'Moderna Dallas')}" loading="lazy" class="w-full h-full object-cover img-zoom" />
              </div>
              ${ph.caption ? `<figcaption class="p-4 font-body text-body-md text-light-on-surface-variant">${escapeHtml(ph.caption)}</figcaption>` : ''}
            </figure>
          `
        )
        .join('');
    }

    const testText = document.getElementById('landing-testimonial-text');
    const testAuthor = document.getElementById('landing-testimonial-author');
    if (testText && config.testimonio_texto) testText.textContent = `“${config.testimonio_texto}”`;
    if (testAuthor && config.testimonio_autor) testAuthor.textContent = `— ${config.testimonio_autor}`;
  }

  if (liveSyncEnabled) {
    void syncLiveContent();
    void syncLandingContent();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAcademyApp);
} else {
  initAcademyApp();
}
