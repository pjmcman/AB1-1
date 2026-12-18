# 온기로 대표이사 김해순 소개 사이트

외부 라이브러리 없이 **순수 HTML / CSS / JavaScript**로 만든 반응형 소개 사이트입니다. 내용은 [onkiro.kr](https://onkiro.kr)을 바탕으로 했습니다.
GitHub API로 저장소 목록을 불러오고, "**사용자 이벤트 → 상태 변경 → 화면 업데이트**" 흐름을 직접 구현했습니다.

- **배포 URL**: https://pjmcman.github.io/AB1-1/
- **저장소**: https://github.com/pjmcman/AB1-1

## 사용 기술

| 구분 | 내용 |
| --- | --- |
| 마크업 | HTML5 시맨틱 태그 (`header`, `nav`, `main`, `section`, `article`, `footer`) |
| 스타일 | CSS3 (CSS 변수, Flexbox, Grid, Media Query, Transition/Animation) |
| 스크립트 | Vanilla JavaScript (ES6+, fetch, async/await, Intersection Observer, localStorage) |
| 외부 리소스 | Google Fonts (Gowun Batang, Noto Sans KR), Font Awesome 아이콘 *(허용 범위)* |
| 배포 | GitHub Pages |

## 폴더 구조

```
AB1-1/
├── index.html          # 메인 페이지
├── css/style.css       # 스타일시트 (모바일 퍼스트)
├── js/main.js          # 모든 인터랙션 (defer 로드)
└── images/             # 로고, 스테이 사진, 스크린샷
```

## 주요 기능

### 섹션
Hero(인사말·CTA·타이핑 효과) / 소개 / 온기로(하는 일·스테이 사진) / 기술 / 프로젝트(GitHub API) / 연락(문의 폼) / Footer

### 인터랙션
- **햄버거 메뉴**: 768px 미만에서 표시, `classList.toggle('active')`로 열고 닫음. 메뉴 클릭·바깥 클릭 시 닫힘
- **부드러운 스크롤**: 앵커 클릭 시 `scrollIntoView({ behavior: 'smooth' })`
- **스크롤 탑 버튼**: 스크롤 **300px** 이상에서 표시, 클릭 시 맨 위로 이동
- **네비게이션 배경 변경**: 스크롤 **60px** 이상에서 `.scrolled` 클래스로 배경색 변경
- **다크 모드**: 토글 시 `data-theme` 전환, `localStorage`에 저장되어 새로고침 후에도 유지
- **스크롤 애니메이션**: Intersection Observer, **threshold 0.2**
- **폼 유효성 검사**: 필수값 / 이메일 형식 / 메시지 10자 이상, 필드 아래 에러 메시지, `preventDefault()` 후 Formspree로 전송, 전송 중·성공·실패 메시지

### 기준값 (js/main.js의 `CONFIG`)

| 항목 | 값 |
| --- | --- |
| 스크롤 탑 버튼 표시 | 300px |
| 네비게이션 배경 변경 | 60px |
| Intersection Observer threshold | 0.2 |
| 브레이크포인트 | 768px(태블릿), 1024px(데스크톱) |

### GitHub API 연동
`https://api.github.com/users/pjmcman/repos`를 `fetch` + `async/await`로 호출하고 `try/catch`로 에러를 처리합니다.

| 상태 | UI |
| --- | --- |
| loading | 스피너 + "로딩 중..." |
| success | 카드 리스트 (Grid `auto-fit` + `minmax(min(260px, 100%), 1fr)`) |
| error | "프로젝트를 불러올 수 없습니다" + **다시 시도** 버튼 (403 레이트 리밋·404·네트워크 오류 구분) |
| empty | "표시할 프로젝트가 없습니다" |

저장소 제목과 설명은 `js/main.js`의 `PROJECT_INFO`에서 관리합니다. 여기에도 없고 GitHub 설명도 없는 저장소는 표시하지 않습니다.

## 상태 → 렌더링 흐름

| # | 이벤트 | 상태 | 렌더링 |
| --- | --- | --- | --- |
| 1 | 테마 버튼 `click` | `themeState.theme` | `renderTheme()` → `data-theme` 속성, 아이콘 교체 |
| 2 | 페이지 로드 / 재시도 `click` | `projectState.status` (`loading`/`success`/`error`/`empty`) | `renderProjects()` → 스피너/카드/에러/빈 상태 |
| 3 | 폼 `input` / `submit` | `formState.errors`, `touched`, `status` (`idle`/`sending`/`success`/`error`) | `renderFormErrors()`, `renderFormStatus()` → 에러 메시지·`.invalid`·전송 상태 |
| 4 | 언어 필터 `click` | `projectState.filter` | `renderProjects()` → `filter()`된 카드 목록 |

상태를 바꾸는 함수(`setTheme`, `setProjectState`)가 항상 렌더 함수를 호출하도록 구성해, React의 `setState → re-render` 구조를 미리 흉내 냈습니다.

## 설계 메모

- **시맨틱 구조**: 페이지 골격은 `header/nav/main/footer`, 주제 단위는 `section`, 독립적으로 의미를 가지는 프로젝트 카드는 `article`로 구분했습니다.
- **Flexbox vs Grid**: 한 방향 정렬(네비게이션, 버튼 그룹)은 Flexbox, 행·열 2차원 배치(Hero, 온기로 단계, 프로젝트 카드)는 Grid를 사용했습니다.
- **ES6+**: 화살표 함수, 템플릿 리터럴(카드 HTML 생성), 구조분해 할당(`({ name, html_url, ... }) =>`), `map`/`filter`/`forEach`, `Set`, 기본 매개변수를 사용했습니다.
- **코드 규칙**: `var` 미사용, HTML `onclick` 미사용(모두 `addEventListener`), 인라인 `style` 미사용.

## 보너스 구현

- [x] 언어별 프로젝트 필터링 (`array.filter()`)
- [x] Hero 타이핑 효과
- [x] 시스템 다크 모드 감지 (`prefers-color-scheme`, 저장된 사용자 선택이 우선)
- [x] 폼 실제 전송 (Formspree, `fetch` + `async/await`)

## 스크린샷

| 데스크톱 | 다크 모드 |
| --- | --- |
| ![데스크톱](images/screenshots/desktop.png) | ![다크 모드](images/screenshots/dark.png) |

| 모바일 | 모바일 메뉴 | 모바일 다크 | 태블릿 |
| --- | --- | --- | --- |
| ![모바일](images/screenshots/mobile.png) | ![모바일 메뉴](images/screenshots/mobile-menu.png) | ![모바일 다크](images/screenshots/mobile-dark.png) | ![태블릿](images/screenshots/tablet.png) |

## 로컬 실행

VS Code에서 폴더를 열고 **Live Server** 확장으로 `index.html`을 실행합니다.

> GitHub API는 인증 없이 시간당 60회까지 호출할 수 있으므로 짧은 시간에 반복 새로고침하지 않도록 주의하세요.
