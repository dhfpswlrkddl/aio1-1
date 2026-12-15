# 반응형 개발자 포트폴리오 (Vanilla HTML / CSS / JavaScript)

외부 프레임워크나 라이브러리 없이 순수 **HTML5, CSS3, JavaScript(ES6+)** 만으로 구현한 반응형 웹 포트폴리오 프로젝트입니다.  
단순한 정적 페이지가 아니라 **"사용자 이벤트 → 상태 변경 → DOM 업데이트"** 흐름과 **GitHub API 비동기 상태(로딩/성공/에러/빈 상태) 처리**를 중심으로 설계했습니다.

## 배포 URL

- **GitHub Pages**: https://dhfpswlrkddl.github.io/aio1-1/
  > GitHub 저장소의 `Settings > Pages > Build and deployment`에서 `Deploy from a branch` (`main` / `/ (root)`)를 선택하면 위 주소로 배포됩니다.

## 프로젝트 구조

```text
aio1-1/
├── index.html          # 시맨틱 마크업 기반 메인 페이지
├── css/
│   └── style.css       # 모바일 퍼스트 반응형 CSS & 다크 모드 변수
├── js/
│   └── main.js         # 상태 관리, DOM 조작, 인터랙션 및 GitHub API 연동
├── images/
│   └── profile.svg     # 프로필 일러스트 이미지
└── README.md           # 프로젝트 문서
```

## 사용 기술

- **HTML5**: `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<figure>`, `<footer>` 시맨틱 태그, 폼 `label-id` 접근성 연결
- **CSS3**: CSS Custom Properties(`:root`, `[data-theme="dark"]`), `prefers-color-scheme` 시스템 테마 감지, Flexbox(네비게이션), CSS Grid(`auto-fit`, `minmax`), 모바일 퍼스트 미디어 쿼리(`768px`, `1024px`)
- **JavaScript (ES6+)**: `const`/`let`, 화살표 함수, 템플릿 리터럴, 구조분해 할당, 배열 메서드(`map`, `filter`, `forEach`), `fetch` + `async/await`, `IntersectionObserver`, `localStorage`
- **Icons & Fonts**: Font Awesome 6, Google Fonts (`Inter`, `Noto Sans KR`)

## 주요 기능 및 동작 기준값

| 기능 | 구현 내용 | 설정 기준값 |
| --- | --- | --- |
| **반응형 네비게이션** | 모바일에서 메뉴 숨김 및 햄버거 버튼(`classList.toggle('active')`) 전환 | 브레이크포인트 `768px`, `1024px` |
| **네비게이션 스크롤 스타일** | 스크롤 시 헤더 배경색/테두리/그림자 적용 | `window.scrollY >= 60px` |
| **스크롤 탑 버튼** | 일정 스크롤 이후 버튼 노출, 클릭 시 최상단 부드러운 이동 | `window.scrollY >= 300px` |
| **스크롤 등장 애니메이션** | `IntersectionObserver`로 섹션 가시성 감지 후 `.visible` 클래스 부여 | `threshold: 0.2` |
| **다크 모드 & 시스템 감지** | 토글 버튼 클릭 시 테마 전환 및 `localStorage` 저장, 미설정 시 `prefers-color-scheme` 반영 | Key: `portfolio-theme` |
| **GitHub API 연동** | `https://api.github.com/users/dhfpswlrkddl/repos` 호출 및 언어 필터링 | 로딩 / 성공 / 에러(403 포함) / 빈 상태 UI |
| **Contact 폼 유효성 검사** | `input`/`submit` 이벤트로 필수값 및 이메일 형식 검증, 필드별 에러 메시지 표시 | `event.preventDefault()` |

## 상태 → 렌더링 흐름

1. **다크 모드**: 토글 클릭 → `state.theme` 변경 & `localStorage` 저장 → `renderTheme()`로 `data-theme` 및 아이콘 업데이트
2. **GitHub 프로젝트 목록**: API 요청/응답 → `state.projectsStatus` (`loading` / `success` / `error` / `empty`) 및 `state.projects` 변경 → `renderProjects()`로 상태별 UI 렌더링
3. **언어 필터**: 필터 버튼 클릭 → `state.activeFilter` 변경 → `filter()` 및 `map()`으로 프로젝트 카드 재렌더링
4. **문의 폼**: `input` / `submit` 이벤트 → `state.form.values` 및 `state.form.errors` 갱신 → `renderFormField()` / `renderFormStatus()`로 유효성 및 결과 메시지 표시

## 실행 방법 (로컬 개발)

1. VS Code에서 프로젝트 폴더를 엽니다.
2. **Live Server** 확장을 실행하여 `index.html`을 엽니다.

## 스크린샷

> GitHub Pages 배포 후 아래 영역에 데스크톱, 모바일, 다크 모드 스크린샷 이미지를 추가하세요.

- **데스크톱 화면**: `<!-- ![데스크톱 화면](images/screenshot-desktop.png) -->`
- **모바일 화면**: `<!-- ![모바일 화면](images/screenshot-mobile.png) -->`
- **다크 모드 화면**: `<!-- ![다크 모드 화면](images/screenshot-dark.png) -->`
