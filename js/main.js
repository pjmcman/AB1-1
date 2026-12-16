/* =========================================================
   설정값 (README에 명시)
   ========================================================= */
const CONFIG = {
  GITHUB_USERNAME: 'pjmcman',
  SCROLL_TOP_THRESHOLD: 300, // 이 값(px) 이상 스크롤 시 스크롤 탑 버튼 표시
  NAV_SCROLL_THRESHOLD: 60, // 이 값(px) 이상 스크롤 시 네비게이션 배경 변경
  REVEAL_THRESHOLD: 0.2, // Intersection Observer 임계값
  THEME_STORAGE_KEY: 'theme',
};

/* =========================================================
   DOM 요소 선택
   ========================================================= */
const header = document.querySelector('#header');
const hamburger = document.querySelector('#hamburger');
const navMenu = document.querySelector('#nav-menu');
const navLinks = document.querySelectorAll('.nav__link');
const themeToggle = document.querySelector('#theme-toggle');
const scrollTopBtn = document.querySelector('#scroll-top');
const projectsList = document.querySelector('#projects-list');
const projectsStatus = document.querySelector('#projects-status');
const filtersEl = document.querySelector('#filters');
const form = document.querySelector('#contact-form');
const formSuccess = document.querySelector('#form-success');

/* =========================================================
   1. 다크 모드 — 이벤트 → 테마 상태 변경 → 전체 스타일 변경
   ========================================================= */
const themeState = { theme: 'light' };

const storage = {
  get: (key) => {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  },
  set: (key, value) => {
    try { localStorage.setItem(key, value); } catch (e) { /* 저장 불가 환경 무시 */ }
  },
};

const renderTheme = () => {
  const { theme } = themeState;
  const isDark = theme === 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.innerHTML = `<i class="fa-solid ${isDark ? 'fa-sun' : 'fa-moon'}" aria-hidden="true"></i>`;
  themeToggle.setAttribute('aria-label', isDark ? '라이트 모드로 전환' : '다크 모드로 전환');
};

const setTheme = (theme, { persist = true } = {}) => {
  themeState.theme = theme;
  if (persist) storage.set(CONFIG.THEME_STORAGE_KEY, theme);
  renderTheme();
};

const initTheme = () => {
  const saved = storage.get(CONFIG.THEME_STORAGE_KEY);
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  // 우선순위: 저장된 사용자 선택 > 시스템 설정 (보너스)
  setTheme(saved || (media.matches ? 'dark' : 'light'), { persist: false });

  // 사용자가 직접 선택한 적이 없으면 시스템 설정 변경을 따라간다.
  media.addEventListener('change', (event) => {
    if (!storage.get(CONFIG.THEME_STORAGE_KEY)) {
      setTheme(event.matches ? 'dark' : 'light', { persist: false });
    }
  });

  themeToggle.addEventListener('click', () => {
    setTheme(themeState.theme === 'dark' ? 'light' : 'dark');
  });
};

/* =========================================================
   2. 햄버거 메뉴
   ========================================================= */
const closeMenu = () => {
  hamburger.classList.remove('active');
  navMenu.classList.remove('active');
  hamburger.setAttribute('aria-expanded', 'false');
  hamburger.setAttribute('aria-label', '메뉴 열기');
};

const initMenu = () => {
  hamburger.addEventListener('click', () => {
    const isOpen = navMenu.classList.toggle('active');
    hamburger.classList.toggle('active');
    hamburger.setAttribute('aria-expanded', String(isOpen));
    hamburger.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
  });

  // 부드러운 스크롤 + 메뉴 닫기
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const targetId = link.getAttribute('href');
      const target = document.querySelector(targetId);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.pushState(null, '', targetId);
      closeMenu();
    });
  });
};

/* =========================================================
   3. 스크롤 — 네비게이션 배경, 스크롤 탑 버튼, 현재 메뉴 강조
   ========================================================= */
const handleScroll = () => {
  const { scrollY } = window;
  header.classList.toggle('scrolled', scrollY >= CONFIG.NAV_SCROLL_THRESHOLD);
  scrollTopBtn.classList.toggle('show', scrollY >= CONFIG.SCROLL_TOP_THRESHOLD);
};

const initScroll = () => {
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // 화면 밖 클릭 시 모바일 메뉴 닫기
  document.addEventListener('click', (event) => {
    if (!header.contains(event.target)) closeMenu();
  });
};

/* =========================================================
   4. 스크롤 애니메이션 (Intersection Observer)
   ========================================================= */
const observeReveal = (elements) => {
  if (!('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('visible'));
    return;
  }
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (isIntersecting) {
        target.classList.add('visible');
        obs.unobserve(target);
      }
    });
  }, { threshold: CONFIG.REVEAL_THRESHOLD });

  elements.forEach((el) => observer.observe(el));
};

/* =========================================================
   5. 타이핑 효과 (보너스)
   ========================================================= */
const initTyping = () => {
  const el = document.querySelector('#typing-text');
  const phrases = ['Frontend Developer', 'HTML · CSS · JavaScript', '이벤트 → 상태 → 렌더링'];
  let phraseIndex = 0;
  let charIndex = 0;
  let deleting = false;

  const tick = () => {
    const current = phrases[phraseIndex];
    charIndex += deleting ? -1 : 1;
    el.textContent = current.slice(0, charIndex);

    let delay = deleting ? 50 : 110;
    if (!deleting && charIndex === current.length) {
      deleting = true;
      delay = 1600;
    } else if (deleting && charIndex === 0) {
      deleting = false;
      phraseIndex = (phraseIndex + 1) % phrases.length;
      delay = 400;
    }
    setTimeout(tick, delay);
  };
  tick();
};

/* =========================================================
   6. GitHub API — 호출 → 상태(loading/success/error/empty) → 렌더링
   ========================================================= */
const projectState = {
  status: 'idle', // 'loading' | 'success' | 'error' | 'empty'
  repos: [],
  filter: 'All',
  errorMessage: '',
};

const setProjectState = (patch) => {
  Object.assign(projectState, patch);
  renderProjects();
};

const escapeHTML = (str = '') => str.replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

const formatDate = (iso) => new Date(iso).toLocaleDateString('ko-KR', {
  year: 'numeric', month: 'short', day: 'numeric',
});

// map: GitHub 데이터 → HTML 카드
const createCard = ({ name, html_url, description, language, stargazers_count, forks_count, updated_at }) => `
  <article class="card reveal">
    <h3 class="card__title">
      <a href="${html_url}" target="_blank" rel="noopener">${escapeHTML(name)}</a>
    </h3>
    <p class="card__desc">${escapeHTML(description || '설명이 없습니다.')}</p>
    <div class="card__meta">
      ${language ? `<span class="card__lang"><i class="fa-solid fa-code" aria-hidden="true"></i>${escapeHTML(language)}</span>` : ''}
      <span><i class="fa-solid fa-star" aria-hidden="true"></i>${stargazers_count}</span>
      <span><i class="fa-solid fa-code-fork" aria-hidden="true"></i>${forks_count}</span>
      <span><i class="fa-regular fa-clock" aria-hidden="true"></i>${formatDate(updated_at)}</span>
    </div>
  </article>
`;

const getLanguages = (repos) => ['All', ...new Set(repos.map(({ language }) => language).filter(Boolean))];

const renderFilters = () => {
  const { status, repos, filter } = projectState;
  if (status !== 'success') {
    filtersEl.innerHTML = '';
    return;
  }
  filtersEl.innerHTML = getLanguages(repos)
    .map((lang) => `
      <button type="button" class="filter-btn ${lang === filter ? 'active' : ''}"
              data-lang="${escapeHTML(lang)}" aria-pressed="${lang === filter}">${escapeHTML(lang)}</button>
    `)
    .join('');
};

const renderProjects = () => {
  const { status, repos, filter, errorMessage } = projectState;
  renderFilters();

  if (status === 'loading') {
    projectsList.innerHTML = '';
    projectsStatus.innerHTML = `
      <div class="status-box">
        <div class="spinner" role="status" aria-label="로딩 중"></div>
        <p>로딩 중...</p>
      </div>`;
    return;
  }

  if (status === 'error') {
    projectsList.innerHTML = '';
    projectsStatus.innerHTML = `
      <div class="status-box status-box--error">
        <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
        <p>프로젝트를 불러올 수 없습니다.</p>
        <p>${escapeHTML(errorMessage)}</p>
        <button type="button" class="btn btn--primary" id="retry-btn">다시 시도</button>
      </div>`;
    return;
  }

  // filter: 선택한 언어의 프로젝트만
  const visible = filter === 'All' ? repos : repos.filter(({ language }) => language === filter);

  if (status === 'empty' || visible.length === 0) {
    projectsList.innerHTML = '';
    projectsStatus.innerHTML = `
      <div class="status-box">
        <i class="fa-regular fa-folder-open" aria-hidden="true"></i>
        <p>표시할 프로젝트가 없습니다.</p>
      </div>`;
    return;
  }

  projectsStatus.innerHTML = '';
  projectsList.innerHTML = visible.map(createCard).join('');
  observeReveal(projectsList.querySelectorAll('.reveal'));
};

const fetchRepos = async () => {
  setProjectState({ status: 'loading', errorMessage: '' });

  try {
    const url = `https://api.github.com/users/${CONFIG.GITHUB_USERNAME}/repos?sort=updated&per_page=100`;
    const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });

    if (!response.ok) {
      if (response.status === 403 || response.status === 429) {
        throw new Error('GitHub API 요청 한도(시간당 60회)를 초과했습니다. 잠시 후 다시 시도해주세요.');
      }
      if (response.status === 404) throw new Error('GitHub 사용자를 찾을 수 없습니다.');
      throw new Error(`요청 실패 (HTTP ${response.status})`);
    }

    const data = await response.json();
    const repos = data
      .filter(({ fork }) => !fork)
      .sort((a, b) => b.stargazers_count - a.stargazers_count || new Date(b.updated_at) - new Date(a.updated_at));

    setProjectState({ repos, filter: 'All', status: repos.length ? 'success' : 'empty' });
  } catch (error) {
    const message = error instanceof TypeError ? '네트워크 연결을 확인해주세요.' : error.message;
    setProjectState({ status: 'error', errorMessage: message });
  }
};

const initProjects = () => {
  // 이벤트 위임: 동적으로 생성되는 버튼 처리
  filtersEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.filter-btn');
    if (btn) setProjectState({ filter: btn.dataset.lang });
  });
  projectsStatus.addEventListener('click', (event) => {
    if (event.target.closest('#retry-btn')) fetchRepos();
  });

  document.querySelector('#github-link').href = `https://github.com/${CONFIG.GITHUB_USERNAME}`;
  fetchRepos();
};

/* =========================================================
   7. 폼 — 입력 → 유효성 상태 변경 → 에러 메시지 표시/숨김
   ========================================================= */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const validators = {
  name: (value) => (value.trim() ? '' : '이름을 입력해주세요.'),
  email: (value) => {
    if (!value.trim()) return '이메일을 입력해주세요.';
    return EMAIL_REGEX.test(value.trim()) ? '' : '올바른 이메일 형식이 아닙니다. (예: you@example.com)';
  },
  message: (value) => {
    if (!value.trim()) return '메시지를 입력해주세요.';
    return value.trim().length >= 10 ? '' : '메시지는 10자 이상 입력해주세요.';
  },
};

const formState = {
  errors: { name: '', email: '', message: '' },
  touched: { name: false, email: false, message: false },
  submitted: false,
};

const renderFormErrors = () => {
  Object.entries(formState.errors).forEach(([field, message]) => {
    const show = formState.touched[field] ? message : '';
    const input = form.elements[field];
    document.querySelector(`#${field}-error`).textContent = show;
    input.closest('.form__group').classList.toggle('invalid', Boolean(show));
    input.setAttribute('aria-invalid', String(Boolean(show)));
    if (show) input.setAttribute('aria-describedby', `${field}-error`);
  });
  formSuccess.textContent = formState.submitted ? '메시지가 성공적으로 전송되었습니다. 감사합니다! 🎉' : '';
};

const validateField = (field) => {
  formState.errors[field] = validators[field](form.elements[field].value);
};

const initForm = () => {
  form.addEventListener('input', ({ target }) => {
    const { name } = target;
    if (!validators[name]) return;
    formState.touched[name] = true;
    formState.submitted = false;
    validateField(name);
    renderFormErrors();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    Object.keys(validators).forEach((field) => {
      formState.touched[field] = true;
      validateField(field);
    });

    const firstInvalid = Object.keys(formState.errors).find((field) => formState.errors[field]);
    if (firstInvalid) {
      formState.submitted = false;
      renderFormErrors();
      form.elements[firstInvalid].focus();
      return;
    }

    // 성공: 폼 초기화 후 성공 메시지 표시
    form.reset();
    Object.keys(formState.touched).forEach((field) => { formState.touched[field] = false; });
    formState.submitted = true;
    renderFormErrors();
  });
};

/* =========================================================
   초기화
   ========================================================= */
initTheme();
initMenu();
initScroll();
initTyping();
initProjects();
initForm();
observeReveal(document.querySelectorAll('.reveal'));
document.querySelector('#year').textContent = new Date().getFullYear();
