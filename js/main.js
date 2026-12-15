'use strict';

// =========================================================
// 1. 상수 및 애플리케이션 상태 (Single Source of Truth)
// =========================================================
const GITHUB_USERNAME = 'dhfpswlrkddl';
const GITHUB_API_URL = `https://api.github.com/users/${GITHUB_USERNAME}/repos`;
const THEME_STORAGE_KEY = 'portfolio-theme';
const NAVBAR_SCROLL_THRESHOLD = 60;
const SCROLL_TOP_THRESHOLD = 300;
const OBSERVER_THRESHOLD = 0.2;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const state = {
  theme: 'light',
  isMenuOpen: false,
  isScrolled: false,
  showScrollTop: false,
  projectsStatus: 'idle', // 'idle' | 'loading' | 'success' | 'error' | 'empty'
  projects: [],
  projectsError: '',
  activeFilter: 'all',
  form: {
    values: {
      name: '',
      email: '',
      message: '',
    },
    errors: {
      name: '',
      email: '',
      message: '',
    },
    touched: {
      name: false,
      email: false,
      message: false,
    },
    submitStatus: null, // null | 'success' | 'error'
    submitMessage: '',
  },
};

// =========================================================
// 2. DOM 요소 선택 (querySelector / querySelectorAll)
// =========================================================
const siteHeader = document.querySelector('#site-header');
const navList = document.querySelector('#nav-list');
const navLinks = document.querySelectorAll('.nav-link');
const hamburgerBtn = document.querySelector('#hamburger-btn');
const hamburgerIcon = document.querySelector('#hamburger-icon');
const themeToggleBtn = document.querySelector('#theme-toggle');
const themeIcon = document.querySelector('#theme-icon');
const scrollTopBtn = document.querySelector('#scroll-top-btn');
const revealElements = document.querySelectorAll('.reveal');

const projectFiltersEl = document.querySelector('#project-filters');
const refreshProjectsBtn = document.querySelector('#refresh-projects-btn');
const projectsContainer = document.querySelector('#projects-container');

const contactForm = document.querySelector('#contact-form');
const nameInput = document.querySelector('#contact-name');
const emailInput = document.querySelector('#contact-email');
const messageInput = document.querySelector('#contact-message');
const formStatusEl = document.querySelector('#form-status');

const formFieldMap = {
  name: {
    input: nameInput,
    errorEl: document.querySelector('#name-error'),
  },
  email: {
    input: emailInput,
    errorEl: document.querySelector('#email-error'),
  },
  message: {
    input: messageInput,
    errorEl: document.querySelector('#message-error'),
  },
};

// =========================================================
// 3. 유틸리티 함수
// =========================================================
const escapeHTML = (value) => {
  const str = String(value ?? '');
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
};

const formatDate = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

// =========================================================
// 4. 테마 관리 (상태 변경 -> DOM 렌더링 -> LocalStorage 저장)
// =========================================================
const getInitialTheme = () => {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === 'light' || savedTheme === 'dark') {
    return savedTheme;
  }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
};

const renderTheme = () => {
  const { theme } = state;
  const isDark = theme === 'dark';

  document.documentElement.setAttribute('data-theme', theme);
  themeToggleBtn.setAttribute('aria-pressed', String(isDark));
  themeToggleBtn.setAttribute(
    'aria-label',
    isDark ? '라이트 모드로 전환' : '다크 모드로 전환'
  );

  themeIcon.classList.remove('fa-moon', 'fa-sun');
  themeIcon.classList.add(isDark ? 'fa-sun' : 'fa-moon');
};

const setTheme = (nextTheme, persist = true) => {
  state.theme = nextTheme;
  if (persist) {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  }
  renderTheme();
};

const handleThemeToggle = () => {
  const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
  setTheme(nextTheme, true);
};

// =========================================================
// 5. 네비게이션, 스크롤 및 인터랙션 관리
// =========================================================
const renderMenu = () => {
  const { isMenuOpen } = state;

  navList.classList.toggle('active', isMenuOpen);
  hamburgerBtn.setAttribute('aria-expanded', String(isMenuOpen));
  hamburgerBtn.setAttribute('aria-label', isMenuOpen ? '메뉴 닫기' : '메뉴 열기');

  hamburgerIcon.classList.remove('fa-bars', 'fa-xmark');
  hamburgerIcon.classList.add(isMenuOpen ? 'fa-xmark' : 'fa-bars');
};

const setMenuOpen = (isOpen) => {
  state.isMenuOpen = isOpen;
  renderMenu();
};

const handleHamburgerClick = () => {
  setMenuOpen(!state.isMenuOpen);
};

const renderScrollUI = () => {
  const { isScrolled, showScrollTop } = state;

  if (isScrolled) {
    siteHeader.classList.add('scrolled');
  } else {
    siteHeader.classList.remove('scrolled');
  }

  scrollTopBtn.classList.toggle('visible', showScrollTop);
};

const handleWindowScroll = () => {
  const scrollY = window.scrollY;
  const nextScrolled = scrollY >= NAVBAR_SCROLL_THRESHOLD;
  const nextShowScrollTop = scrollY >= SCROLL_TOP_THRESHOLD;

  if (
    nextScrolled !== state.isScrolled ||
    nextShowScrollTop !== state.showScrollTop
  ) {
    state.isScrolled = nextScrolled;
    state.showScrollTop = nextShowScrollTop;
    renderScrollUI();
  }
};

const handleSmoothScrollClick = (event) => {
  const link = event.currentTarget;
  const targetId = link.getAttribute('href');

  if (!targetId || !targetId.startsWith('#')) return;

  const targetSection = document.querySelector(targetId);
  if (!targetSection) return;

  event.preventDefault();
  targetSection.scrollIntoView({ behavior: 'smooth' });

  if (state.isMenuOpen) {
    setMenuOpen(false);
  }
};

const handleScrollTopClick = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const initScrollReveal = () => {
  if (!('IntersectionObserver' in window)) {
    revealElements.forEach((element) => element.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          currentObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: OBSERVER_THRESHOLD }
  );

  revealElements.forEach((element) => observer.observe(element));
};

// =========================================================
// 6. GitHub API 연동 & Projects 렌더링 (상태 -> 화면 업데이트)
// =========================================================
const getUniqueLanguages = (repos) => {
  const languages = repos
    .map((repo) => repo.language)
    .filter((lang) => Boolean(lang));

  return ['all', ...new Set(languages)];
};

const renderProjectFilters = () => {
  const { projects, activeFilter } = state;
  const filterOptions = getUniqueLanguages(projects);

  const buttonsHTML = filterOptions
    .map((filterValue) => {
      const label = filterValue === 'all' ? '전체' : escapeHTML(filterValue);
      const activeClass = activeFilter === filterValue ? 'active' : '';
      return `<button type="button" class="filter-btn ${activeClass}" data-filter="${escapeHTML(filterValue)}">${label}</button>`;
    })
    .join('');

  projectFiltersEl.innerHTML = buttonsHTML;
};

const createProjectCardHTML = (repo) => {
  const {
    name,
    description,
    html_url: htmlUrl,
    stargazers_count: stars,
    forks_count: forks,
    language,
    updated_at: updatedAt,
  } = repo;

  const safeName = escapeHTML(name);
  const safeDesc = escapeHTML(
    description || '저장소에 등록된 설명이 아직 없습니다.'
  );
  const safeLang = escapeHTML(language || 'Other');
  const safeUrl = escapeHTML(htmlUrl);
  const formattedDate = formatDate(updatedAt);

  return `
    <article class="project-card">
      <div class="project-header">
        <h3 class="project-title">${safeName}</h3>
        <span class="project-lang">${safeLang}</span>
      </div>
      <p class="project-desc">${safeDesc}</p>
      <div class="project-footer">
        <div class="project-stats">
          <span class="project-stat" aria-label="별표 수">
            <i class="fa-regular fa-star" aria-hidden="true"></i>
            <span>${stars}</span>
          </span>
          <span class="project-stat" aria-label="포크 수">
            <i class="fa-solid fa-code-fork" aria-hidden="true"></i>
            <span>${forks}</span>
          </span>
          <span class="project-stat" title="최근 업데이트">${formattedDate}</span>
        </div>
        <a
          href="${safeUrl}"
          target="_blank"
          rel="noopener noreferrer"
          class="project-link"
        >
          <span>GitHub</span>
          <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
        </a>
      </div>
    </article>
  `;
};

const renderProjects = () => {
  const { projectsStatus, projects, projectsError, activeFilter } = state;

  if (projectsStatus === 'loading') {
    projectsContainer.innerHTML = `
      <div class="state-box" role="status">
        <div class="state-spinner" aria-hidden="true"></div>
        <p class="state-message">로딩 중...</p>
        <p class="state-detail">GitHub 저장소 정보를 불러오고 있습니다.</p>
      </div>
    `;
    return;
  }

  if (projectsStatus === 'error') {
    projectsContainer.innerHTML = `
      <div class="state-box" role="alert">
        <i class="fa-solid fa-circle-exclamation state-icon is-error" aria-hidden="true"></i>
        <p class="state-message">프로젝트를 불러올 수 없습니다</p>
        <p class="state-detail">${escapeHTML(projectsError)}</p>
        <button type="button" id="retry-projects-btn" class="btn btn-primary btn-sm">
          <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
          <span>다시 시도</span>
        </button>
      </div>
    `;

    const retryBtn = projectsContainer.querySelector('#retry-projects-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', fetchProjects);
    }
    return;
  }

  const filteredProjects =
    activeFilter === 'all'
      ? projects
      : projects.filter((repo) => repo.language === activeFilter);

  if (projectsStatus === 'empty' || filteredProjects.length === 0) {
    projectsContainer.innerHTML = `
      <div class="state-box">
        <i class="fa-regular fa-folder-open state-icon" aria-hidden="true"></i>
        <p class="state-message">표시할 프로젝트가 없습니다</p>
        <p class="state-detail">선택한 조건에 해당하는 공개 저장소가 없습니다.</p>
      </div>
    `;
    return;
  }

  const cardsHTML = filteredProjects
    .map((repo) => createProjectCardHTML(repo))
    .join('');

  projectsContainer.innerHTML = `<div class="projects-grid">${cardsHTML}</div>`;
};

const fetchProjects = async () => {
  state.projectsStatus = 'loading';
  state.projectsError = '';
  renderProjects();

  try {
    const response = await fetch(GITHUB_API_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
    });

    if (response.status === 403) {
      throw new Error(
        'GitHub API 요청 제한(시간당 60회)을 초과했습니다. 잠시 후 다시 시도해 주세요.'
      );
    }

    if (!response.ok) {
      throw new Error(`서버 응답 오류가 발생했습니다. (상태 코드: ${response.status})`);
    }

    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      state.projects = [];
      state.projectsStatus = 'empty';
      renderProjectFilters();
      renderProjects();
      return;
    }

    // 최근 업데이트 순으로 정렬
    state.projects = [...data].sort(
      (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
    );
    state.projectsStatus = 'success';

    if (
      state.activeFilter !== 'all' &&
      !state.projects.some((repo) => repo.language === state.activeFilter)
    ) {
      state.activeFilter = 'all';
    }

    renderProjectFilters();
    renderProjects();
  } catch (error) {
    state.projectsStatus = 'error';
    state.projectsError =
      error instanceof Error
        ? error.message
        : '네트워크 연결 상태를 확인해 주세요.';
    renderProjects();
  }
};

const handleFilterClick = (event) => {
  const filterBtn = event.target.closest('.filter-btn');
  if (!filterBtn) return;

  const { filter } = filterBtn.dataset;
  if (!filter || filter === state.activeFilter) return;

  state.activeFilter = filter;
  renderProjectFilters();
  renderProjects();
};

// =========================================================
// 7. Contact 폼 유효성 검사 (이벤트 -> 상태 -> DOM 업데이트)
// =========================================================
const validateField = (fieldName, value) => {
  const trimmedValue = value.trim();

  if (fieldName === 'name') {
    if (!trimmedValue) return '이름을 입력해 주세요.';
    if (trimmedValue.length < 2) return '이름은 2글자 이상 입력해 주세요.';
    return '';
  }

  if (fieldName === 'email') {
    if (!trimmedValue) return '이메일을 입력해 주세요.';
    if (!EMAIL_REGEX.test(trimmedValue)) {
      return '올바른 이메일 형식(예: name@example.com)을 입력해 주세요.';
    }
    return '';
  }

  if (fieldName === 'message') {
    if (!trimmedValue) return '메시지를 입력해 주세요.';
    if (trimmedValue.length < 10) return '메시지는 10자 이상 입력해 주세요.';
    return '';
  }

  return '';
};

const renderFormField = (fieldName) => {
  const { input, errorEl } = formFieldMap[fieldName];
  const errorMessage = state.form.errors[fieldName];
  const isTouched = state.form.touched[fieldName];

  errorEl.textContent = errorMessage;

  if (errorMessage) {
    input.classList.add('is-invalid');
    input.classList.remove('is-valid');
    input.setAttribute('aria-invalid', 'true');
  } else if (isTouched && state.form.values[fieldName].trim()) {
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
    input.setAttribute('aria-invalid', 'false');
  } else {
    input.classList.remove('is-invalid', 'is-valid');
    input.removeAttribute('aria-invalid');
  }
};

const renderFormStatus = () => {
  const { submitStatus, submitMessage } = state.form;

  formStatusEl.classList.remove('success', 'error');
  formStatusEl.textContent = submitMessage;

  if (submitStatus === 'success') {
    formStatusEl.classList.add('success');
  } else if (submitStatus === 'error') {
    formStatusEl.classList.add('error');
  }
};

const handleFormInput = (event) => {
  const { name, value } = event.target;
  if (!(name in state.form.values)) return;

  state.form.values[name] = value;
  state.form.touched[name] = true;
  state.form.errors[name] = validateField(name, value);

  if (state.form.submitStatus) {
    state.form.submitStatus = null;
    state.form.submitMessage = '';
    renderFormStatus();
  }

  renderFormField(name);
};

const handleFormSubmit = (event) => {
  event.preventDefault();

  const fieldNames = Object.keys(state.form.values);
  let hasError = false;

  fieldNames.forEach((fieldName) => {
    const value = state.form.values[fieldName];
    const errorMessage = validateField(fieldName, value);

    state.form.touched[fieldName] = true;
    state.form.errors[fieldName] = errorMessage;
    renderFormField(fieldName);

    if (errorMessage) {
      hasError = true;
    }
  });

  if (hasError) {
    state.form.submitStatus = 'error';
    state.form.submitMessage = '입력하신 항목을 다시 확인해 주세요.';
    renderFormStatus();

    const firstInvalidField = fieldNames.find(
      (fieldName) => Boolean(state.form.errors[fieldName])
    );
    if (firstInvalidField) {
      formFieldMap[firstInvalidField].input.focus();
    }
    return;
  }

  const senderName = state.form.values.name.trim();
  state.form.submitStatus = 'success';
  state.form.submitMessage = `${senderName}님, 메시지가 성공적으로 전송되었습니다! 확인 후 회신드리겠습니다.`;
  renderFormStatus();

  contactForm.reset();
  fieldNames.forEach((fieldName) => {
    state.form.values[fieldName] = '';
    state.form.errors[fieldName] = '';
    state.form.touched[fieldName] = false;
    renderFormField(fieldName);
  });
};

// =========================================================
// 8. 이벤트 연결 및 애플리케이션 초기화
// =========================================================
const bindEvents = () => {
  themeToggleBtn.addEventListener('click', handleThemeToggle);
  hamburgerBtn.addEventListener('click', handleHamburgerClick);
  scrollTopBtn.addEventListener('click', handleScrollTopClick);
  window.addEventListener('scroll', handleWindowScroll, { passive: true });

  // 네비게이션 및 페이지 내 앵커 링크 부드러운 스크롤
  const anchorLinks = document.querySelectorAll('a[href^="#"]');
  anchorLinks.forEach((link) => {
    link.addEventListener('click', handleSmoothScrollClick);
  });

  // 모바일 메뉴 외부 클릭 시 닫기 및 ESC 키 닫기
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.isMenuOpen) {
      setMenuOpen(false);
    }
  });

  // 시스템 다크 모드 변경 감지 (사용자가 수동 설정하지 않은 경우 반영)
  const colorSchemeMedia = window.matchMedia('(prefers-color-scheme: dark)');
  colorSchemeMedia.addEventListener('change', (event) => {
    if (!localStorage.getItem(THEME_STORAGE_KEY)) {
      setTheme(event.matches ? 'dark' : 'light', false);
    }
  });

  // Projects 필터 및 새로고침
  projectFiltersEl.addEventListener('click', handleFilterClick);
  refreshProjectsBtn.addEventListener('click', fetchProjects);

  // Contact 폼 입력 및 제출
  [nameInput, emailInput, messageInput].forEach((input) => {
    input.addEventListener('input', handleFormInput);
  });
  contactForm.addEventListener('submit', handleFormSubmit);
};

const init = () => {
  state.theme = getInitialTheme();
  renderTheme();
  renderMenu();
  handleWindowScroll();
  initScrollReveal();
  bindEvents();
  fetchProjects();
};

init();
