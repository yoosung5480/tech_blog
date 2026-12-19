# Yoosung's Dev Blog

개발과 공부 기록을 Markdown으로 작성하고 React, TypeScript, Vite로 정적 페이지를 만들어 GitHub Pages에 배포하는 기술 블로그입니다.

## 설치 방법

Node.js 22.12 이상과 npm이 필요합니다. GitHub Actions에서는 Node.js 24를 사용합니다.

```sh
npm ci
```

## 실행 방법

| 명령어 | 동작 |
| --- | --- |
| `npm run dev` | [개발 서버](http://localhost:4321/)를 열고 글과 설정 변경을 자동 반영합니다. |
| `npm test` | Markdown 렌더링, 분류, 링크, SEO와 정적 빌드를 검사합니다. |
| `npm run build` | TypeScript 검사 후 각 URL의 HTML과 첨부 파일, 사이트맵을 `dist/`에 생성합니다. |
| `npm run preview` | 마지막 빌드 결과를 [배포 경로](http://localhost:4173/tech_blog/)에서 확인합니다. |

`master`에 푸시하면 [배포 워크플로우](.github/workflows/deploy.yml)가 테스트와 빌드를 실행하고 `dist/`를 GitHub Pages에 게시합니다. 로컬 빌드는 `blog.config.yaml`의 `site.url`을 사용합니다. 워크플로우에서는 Pages의 실제 URL을 `SITE_URL`로 전달합니다.

## 디렉터리 구조

```text
tech-blog/
├── .github/workflows/          # GitHub Pages 배포
├── posts/
│   └── DevOps/
│       ├── 2026-11-28-github-actions-pages/
│       │   ├── config.yaml     # 제목, 요약, 태그, SEO 제목
│       │   ├── content.md      # 본문
│       │   └── content/        # 이미지와 실습 파일
│       └── 2026-12-19-github-actions-ssh/
├── blog.config.yaml            # 블로그 전체 설정
├── public/
│   ├── favicon.svg
│   └── fonts/                  # 글꼴 라이선스
├── src/
│   ├── main.tsx                # 브라우저에서 React 연결
│   ├── app/
│   │   ├── App.tsx             # URL별 페이지와 공통 레이아웃
│   │   └── render.tsx          # 정적 HTML, SEO, 사이트맵 생성
│   ├── pages/
│   │   ├── Home/               # 소개와 전체 게시글 목록
│   │   ├── Post/               # 개별 게시글
│   │   ├── Category/           # 카테고리별 게시글
│   │   ├── Archive/            # 날짜별 게시글
│   │   └── Tag/                # 태그별 게시글
│   └── shared/
│       ├── assets/             # 공용 리소스와 첨부 파일 경로
│       ├── data/               # YAML과 Markdown 처리, 페이지 구성
│       ├── hooks/              # 목차, 코드 복사, Mermaid
│       └── ui/                 # 공통 컴포넌트와 스타일
├── tests/                      # 빌드 및 Markdown 테스트
├── index.html                  # HTML 진입점
├── package.json                # 실행 스크립트와 의존성
├── package-lock.json           # 의존성 버전 관리
├── tsconfig.json               # TypeScript 설정
├── vite.config.ts              # 개발 서버와 정적 빌드 설정
└── dist/                       # 빌드 결과물
```

## 글 작성

`posts/{카테고리}/{YYYY-MM-DD-slug}/`에 글을 추가합니다. 예를 들어 `posts/Backend/2026-12-01-fastapi-intro/`의 주소는 사이트 기준 `/backend/fastapi-intro/`입니다. 같은 카테고리의 글은 날짜가 달라도 서로 다른 slug를 사용합니다.

1. `config.yaml`에 필수 항목인 `title`과 `description`을 적습니다. `tags`와 `seo_title`은 선택 사항입니다.
2. `content.md`에 본문을 작성합니다. 표, 코드 블록, KaTeX 수식, Mermaid 다이어그램을 사용할 수 있습니다.
3. 이미지와 예제 파일은 `content/` 아래에 넣고 `![그림](./content/images/figure.png)`처럼 상대 경로로 연결합니다.

카테고리, 월별 아카이브, 태그, 이전 글과 다음 글은 자동으로 생성됩니다. 같은 날의 글은 URL 순서로 이전 글과 다음 글을 연결합니다. 전체 설정은 [blog.config.yaml](blog.config.yaml)에서 관리합니다.

## Contact ME

[GitHub](https://github.com/yoosung5480) · [포트폴리오](https://yoosung5480.github.io/portfolio/)
