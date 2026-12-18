/* =========================================================
   설정값 (README에 명시)
   ========================================================= */
const CONFIG = {
  GITHUB_USERNAME: 'pjmcman',
  CONTACT_EMAIL: 'onkiro@naver.com',
  FORM_ENDPOINT: 'https://formspree.io/f/xyejdjaa',
  SCROLL_TOP_THRESHOLD: 300, // 이 값(px) 이상 스크롤 시 스크롤 탑 버튼 표시
  NAV_SCROLL_THRESHOLD: 60, // 이 값(px) 이상 스크롤 시 네비게이션 배경 변경
  REVEAL_THRESHOLD: 0.2, // Intersection Observer 임계값
  THEME_STORAGE_KEY: 'theme',
};

/* 저장소 이름만으로는 내용을 알기 어려워 제목과 설명을 붙인다. 적힌 순서대로 먼저 표시된다. */
const PROJECT_INFO = {
  'B2-3': { title: '온기로 웹 서비스', desc: '온기로를 소개하고 AI로 빈집 상담을 해 주는 웹사이트' },
  'M1-2': { title: '온기로 객실 관리자', desc: '가상 예약 데이터로 객실 현황을 분석하고 AI에게 물어보는 관리자 웹앱' },
  'M1-1': { title: '홍성군 관광객 분석', desc: '시뮬레이션 데이터로 관광객 추세와 계절성을 살펴본 분석 연습' },
  'B1-2': { title: '온기로 브랜드 광고', desc: '이미지, 영상, 음악, 내레이션을 AI 도구로 만든 짧은 광고' },
  'B1-3': { title: '이메일 자동화', desc: '중요한 메일을 골라내고 답장 초안을 쓰는 노코드 자동화' },
  'AB1-1': { title: '이 소개 사이트', desc: '라이브러리 없이 HTML, CSS, JavaScript로 만든 반응형 사이트' },
  'E1-3': { title: 'Mini NPU 시뮬레이터', desc: 'MAC 연산으로 패턴을 판정하는 Python 콘솔 프로그램' },
  'git-quiz-mission': { title: '나만의 퀴즈 게임', desc: '문제를 풀고 추가하고 최고 점수를 저장하는 Python 콘솔 게임' },
  'E1-1': { title: '개발 환경 구축', desc: '터미널, Docker, Git으로 어디서나 같은 실행 환경 만들기' },
};
const HIDDEN_REPOS = ['B1-1']; // 연동 확인용 저장소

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
const formStatus = document.querySelector('#form-status');
const formSubmit = document.querySelector('#form-submit');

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
  const phrases = ['진단합니다', '고칩니다', '다시 엽니다'];
  // 움직임 줄이기 설정이면 HTML에 적힌 문구를 그대로 둔다.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
const createCard = ({ name, html_url, homepage, description, language, updated_at }) => {
  const { title = name, desc = description } = PROJECT_INFO[name] || {};
  const hasLive = /^https?:\/\//.test(homepage || '');
  return `
  <article class="card reveal">
    <h3 class="card__title">
      <a href="${escapeHTML(html_url)}" target="_blank" rel="noopener">${escapeHTML(title)}</a>
    </h3>
    <p class="card__desc">${escapeHTML(desc)}</p>
    ${hasLive ? `<a class="card__live" href="${escapeHTML(homepage)}" target="_blank" rel="noopener">사이트 열기</a>` : ''}
    <div class="card__meta">
      ${language ? `<span class="card__lang">${escapeHTML(language)}</span>` : ''}
      <span>${formatDate(updated_at)} 업데이트</span>
    </div>
  </article>
`;
};

const projectOrder = ({ name }) => {
  const index = Object.keys(PROJECT_INFO).indexOf(name);
  return index === -1 ? Infinity : index;
};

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
              data-lang="${escapeHTML(lang)}" aria-pressed="${lang === filter}">${lang === 'All' ? '전체' : escapeHTML(lang)}</button>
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
      // 소개할 설명이 있는 저장소만 보여준다.
      .filter(({ fork, name, description }) => !fork && !HIDDEN_REPOS.includes(name) && (PROJECT_INFO[name] || description))
      .sort((a, b) => {
        const [x, y] = [projectOrder(a), projectOrder(b)];
        return x === y ? new Date(b.updated_at) - new Date(a.updated_at) : x - y;
      });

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
  status: 'idle', // 'sending' | 'success' | 'error'
};

const FORM_MESSAGES = {
  idle: '',
  sending: '보내는 중입니다...',
  success: '메시지를 보냈습니다. 감사합니다!',
  error: `메시지를 보내지 못했습니다. 잠시 후 다시 시도하거나 ${CONFIG.CONTACT_EMAIL}로 보내 주세요.`,
};

const renderFormStatus = () => {
  const { status } = formState;
  formStatus.textContent = FORM_MESSAGES[status];
  formStatus.classList.toggle('form__status--error', status === 'error');
  formSubmit.disabled = status === 'sending';
};

const setFormStatus = (status) => {
  formState.status = status;
  renderFormStatus();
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
};

const validateField = (field) => {
  formState.errors[field] = validators[field](form.elements[field].value);
};

const initForm = () => {
  form.addEventListener('input', ({ target }) => {
    const { name } = target;
    if (!validators[name]) return;
    formState.touched[name] = true;
    if (formState.status !== 'sending') setFormStatus('idle');
    validateField(name);
    renderFormErrors();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (formState.status === 'sending') return;
    Object.keys(validators).forEach((field) => {
      formState.touched[field] = true;
      validateField(field);
    });

    const firstInvalid = Object.keys(formState.errors).find((field) => formState.errors[field]);
    if (firstInvalid) {
      setFormStatus('idle');
      renderFormErrors();
      form.elements[firstInvalid].focus();
      return;
    }

    renderFormErrors();
    setFormStatus('sending');

    try {
      const response = await fetch(CONFIG.FORM_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      if (!response.ok) throw new Error(`전송 실패 (HTTP ${response.status})`);

      form.reset();
      Object.keys(formState.touched).forEach((field) => { formState.touched[field] = false; });
      renderFormErrors();
      setFormStatus('success');
    } catch (error) {
      // 다시 보낼 수 있도록 입력값은 지우지 않는다.
      setFormStatus('error');
    }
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
