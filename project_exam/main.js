import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function formatRating(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(1) : '—';
}

function escapeHtml(unsafe) {
  return String(unsafe)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

const hasSupabaseConfig =
  typeof supabaseUrl === 'string' &&
  supabaseUrl.trim().length > 0 &&
  typeof supabaseAnonKey === 'string' &&
  supabaseAnonKey.trim().length > 0;

const supabase = hasSupabaseConfig ? createClient(supabaseUrl, supabaseAnonKey) : null;

let allMovies = [];
let allCategories = ['All'];
let currentCategory = 'All';
let isMobileMenuOpen = false;

const icon = {
  film: () => `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="icon icon--film">
      <path d="M4 7h16M4 17h16M7 4v16M17 4v16" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      <path d="M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="2" />
    </svg>
  `,
  menu: () => `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="icon icon--menu">
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    </svg>
  `,
  x: () => `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="icon icon--x">
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    </svg>
  `,
  star: (sizeClass = 'icon--md') => `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="icon icon--star ${sizeClass}">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
    </svg>
  `,
  playSm: () => `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="icon icon--playSm">
      <path d="M8 5v14l11-7-11-7z"/>
    </svg>
  `,
  playLg: () => `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="icon icon--playLg">
      <path d="M8 5v14l11-7-11-7z"/>
    </svg>
  `,
  info: () => `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="icon icon--info">
      <path d="M12 16v-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      <path d="M12 8h.01" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
      <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" stroke="currentColor" stroke-width="2" />
    </svg>
  `,
  calendar: () => `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="icon icon--calendar">
      <path d="M8 2v4M16 2v4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      <path d="M3 10h18" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      <path d="M5 6h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="2" />
    </svg>
  `,
};

const headerTopClasses = ['header--top'];
const headerScrolledClasses = ['header--scrolled'];

function setHeaderScrolled(scrolled) {
  const header = document.getElementById('header');
  if (!header) return;
  headerTopClasses.forEach((c) => header.classList.toggle(c, !scrolled));
  headerScrolledClasses.forEach((c) => header.classList.toggle(c, scrolled));
}

function setMobileMenuOpen(open) {
  isMobileMenuOpen = open;
  const menu = document.getElementById('mobile-menu');
  const iconSlot = document.getElementById('mobile-menu-icon');
  if (!menu || !iconSlot) return;
  menu.classList.toggle('is-open', open);
  iconSlot.innerHTML = open ? icon.x() : icon.menu();
}

function scrollToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const header = document.getElementById('header');
  const headerHeight = header ? header.offsetHeight : 0;
  const top = el.getBoundingClientRect().top + window.scrollY - headerHeight;
  window.scrollTo({ top, behavior: 'smooth' });
}

function setLoadingState(loading) {
  const grid = document.getElementById('movie-grid');
  if (!grid) return;

  if (loading) {
    grid.innerHTML = `
      <div class="emptyState">
        <div class="code">Loading…</div>
      </div>
    `;
  }
}

function hydrateFromMovies(movies) {
  allMovies = Array.isArray(movies) ? movies : [];

  const categories = Array.from(
    new Set(
      allMovies
        .map((m) => m?.category)
        .filter((c) => typeof c === 'string' && c.trim().length > 0)
        .map((c) => c.trim())
    )
  ).sort((a, b) => a.localeCompare(b));

  currentCategory = 'All';
  allCategories = ['All', ...categories];
  renderCategoryButtons(allCategories);
  renderHero();
  renderMovies();
}

async function loadMoviesFromJson() {
  const grid = document.getElementById('movie-grid');
  try {
    const res = await fetch('./movies.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Failed to fetch movies.json (${res.status})`);
    const json = await res.json();
    hydrateFromMovies(json);
  } catch (e) {
    console.error('Error loading ./movies.json:', e);
    if (grid) {
      grid.innerHTML = `
        <div class="emptyState">
          Could not load <span class="code">movies.json</span>. Make sure it exists in <span class="code">/public</span>.
        </div>
      `;
    }
  }
}

async function loadMovies() {
  setLoadingState(true);

  if (!hasSupabaseConfig) {
    console.warn('Missing Supabase env vars. Falling back to ./movies.json');
    await loadMoviesFromJson();
    return;
  }

  const { data, error } = await supabase.from('movies').select('*').order('created_at', { ascending: false });

  if (error) {
    console.error('Error loading movies:', error);
    // If Supabase fails, show local demo data instead.
    await loadMoviesFromJson();
    return;
  }

  const movies = Array.isArray(data) ? data : [];
  if (movies.length === 0) {
    console.warn('Supabase returned 0 movies. Falling back to ./movies.json');
    await loadMoviesFromJson();
    return;
  }

  hydrateFromMovies(movies);
}

function renderHero() {
  const featuredMovie =
    allMovies.find((movie) => movie?.featured || movie?.is_featured) || allMovies[0];

  if (!featuredMovie) return;

  const heroImg = document.getElementById('hero-img');
  const heroSkeleton = document.getElementById('hero-skeleton');
  const heroTitle = document.getElementById('hero-title');
  const heroRating = document.getElementById('hero-rating');
  const heroYear = document.getElementById('hero-year');
  const heroCategory = document.getElementById('hero-category');
  const heroDescription = document.getElementById('hero-description');
  const heroDetailsBtn = document.getElementById('hero-details-btn');

  // exam_project Hero uses poster image for the background
  const imageUrl = featuredMovie.poster_url || featuredMovie.banner_url || '';
  if (heroImg) {
    heroImg.src = imageUrl;
    heroImg.alt = featuredMovie.title ?? '';
    heroImg.classList.toggle('hidden', !imageUrl);
  }
  if (heroSkeleton) heroSkeleton.classList.toggle('hidden', Boolean(imageUrl));

  if (heroTitle) heroTitle.textContent = featuredMovie.title ?? '';
  if (heroRating) heroRating.textContent = formatRating(featuredMovie.rating);
  if (heroYear) heroYear.textContent = featuredMovie.year ?? '';
  if (heroCategory) heroCategory.textContent = featuredMovie.category ?? '';
  if (heroDescription) heroDescription.textContent = featuredMovie.description ?? '';

  if (heroDetailsBtn) {
    heroDetailsBtn.onclick = () => openModal(featuredMovie);
  }
}

function renderCategoryButtons(categories) {
  const container = document.getElementById('category-filters');
  if (!container) return;

  container.innerHTML = categories
    .map((category) => {
      const active = category === currentCategory;
      return `
        <button
          type="button"
          data-category="${escapeHtml(category)}"
          class="categoryBtn ${active ? 'categoryBtn--active' : ''}"
        >
          ${escapeHtml(category)}
        </button>
      `;
    })
    .join('');
}

function renderMovies() {
  const grid = document.getElementById('movie-grid');
  const empty = document.getElementById('movies-empty');
  if (!grid || !empty) return;

  const filteredMovies =
    currentCategory === 'All'
      ? allMovies
      : allMovies.filter((movie) => movie?.category === currentCategory);

  empty.classList.toggle('hidden', filteredMovies.length !== 0);

  grid.innerHTML = filteredMovies
    .map((movie) => {
      const id = escapeHtml(movie.id);
      const poster = escapeHtml(movie.poster_url);
      const title = escapeHtml(movie.title);
      const year = escapeHtml(movie.year);
      const category = escapeHtml(movie.category);
      const rating = escapeHtml(formatRating(movie.rating));

      return `
        <button
          type="button"
          data-movie-id="${id}"
          class="movieCard"
        >
          <div class="movieCard__poster">
            <img
              src="${poster}"
              alt="${title}"
              loading="lazy"
              class="movieCard__posterImg"
            />

            <div class="movieCard__hoverOverlay">
              <div class="playBubble">${icon.playLg()}</div>
            </div>

            <div class="ratingBadge">
              ${icon.star('icon--sm')}
              <span class="ratingBadge__text">${rating}</span>
            </div>
      </div>

          <div class="movieCard__body">
            <h3 class="movieCard__title">
              ${title}
            </h3>
            <div class="movieCard__meta">
              <span class="movieCard__year">${year}</span>
              <span class="movieCard__cat">
                ${category}
              </span>
        </div>
      </div>
        </button>
      `;
    })
    .join('');
}

function openModal(movie) {
  const root = document.getElementById('movie-modal-root');
  if (!root) return;

  const poster = escapeHtml(movie.poster_url ?? '');
  const title = escapeHtml(movie.title ?? '');
  const rating = escapeHtml(formatRating(movie.rating));
  const year = escapeHtml(movie.year ?? '');
  const category = escapeHtml(movie.category ?? '');
  const description = escapeHtml(movie.description ?? '');

  root.innerHTML = `
    <div id="movie-modal" class="modalOverlay fadeIn">
      <div data-modal-panel="true" class="modalPanel scaleIn">
        <button id="modal-close" type="button" class="modalClose" aria-label="Close modal">
          ${icon.x()}
        </button>

        <div class="modalHero">
          <img src="${poster}" alt="${title}" class="modalHero__img" />
          <div class="modalHero__shade"></div>

          <div class="modalHero__content">
            <h2 class="modalTitle">${title}</h2>
            <div class="modalChips">
              <div class="modalChip">
                ${icon.star('icon--md')}
                <span class="chip__value">${rating}</span>
              </div>
              <div class="modalChip">
                ${icon.calendar()}
                <span>${year}</span>
              </div>
              <div class="modalChip modalChip--cat">${category}</div>
            </div>
          </div>
        </div>

        <div class="modalBody">
          <div>
            <h3 class="modalSubTitle">Synopsis</h3>
            <p class="modalText">${description}</p>
          </div>

          <button type="button" class="btn btn--primary btn--wide">
            ${icon.playSm()}
            <span>Watch Trailer</span>
          </button>
        </div>
      </div>
    </div>
  `;

  // Close handlers
  const modal = document.getElementById('movie-modal');
  const panel = root.querySelector('[data-modal-panel="true"]');
  const closeBtn = document.getElementById('modal-close');
  if (modal) modal.addEventListener('click', closeModal);
  if (panel) panel.addEventListener('click', (e) => e.stopPropagation());
  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  document.body.style.overflow = 'hidden';
}

function closeModal() {
  const root = document.getElementById('movie-modal-root');
  if (root) root.innerHTML = '';
  document.body.style.overflow = 'unset';
}

function filterMoviesByCategory(category) {
  currentCategory = category;
  renderCategoryButtons(allCategories);
  renderMovies();
}

function handleScroll() {
  setHeaderScrolled(window.scrollY > 50);
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal();
  }
});

window.addEventListener('scroll', handleScroll);

window.addEventListener('resize', () => {
  if (window.innerWidth >= 768) setMobileMenuOpen(false);
});

function wireEvents() {
  const brandBtn = document.getElementById('brand-btn');
  const mobileBtn = document.getElementById('mobile-menu-btn');

  if (brandBtn) {
    brandBtn.addEventListener('click', () => {
      filterMoviesByCategory('All');
      scrollToSection('hero');
    });
  }

  if (mobileBtn) {
    mobileBtn.addEventListener('click', () => {
      setMobileMenuOpen(!isMobileMenuOpen);
    });
  }

  // Event delegation for nav/category/movie cards
  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const navBtn = target.closest('[data-nav]');
    if (navBtn) {
      const item = navBtn.getAttribute('data-nav');
      setMobileMenuOpen(false);
      if (item === 'Home') scrollToSection('hero');
      if (item === 'Movies') scrollToSection('movies');
      if (item === 'Categories') scrollToSection('movies');
      return;
    }

    const categoryBtn = target.closest('[data-category]');
    if (categoryBtn) {
      const cat = categoryBtn.getAttribute('data-category') || 'All';
      filterMoviesByCategory(cat);
      return;
    }

    const movieBtn = target.closest('[data-movie-id]');
    if (movieBtn) {
      const id = movieBtn.getAttribute('data-movie-id');
      const movie = allMovies.find((m) => String(m.id) === String(id));
      if (movie) openModal(movie);
      return;
    }
  });
}

wireEvents();
setHeaderScrolled(false);

const footerYear = document.getElementById('footer-year');
if (footerYear) footerYear.textContent = String(new Date().getFullYear());

loadMovies();
