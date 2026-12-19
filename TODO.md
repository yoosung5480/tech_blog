
# 1. 프로젝트 설계 원칙

- GitHub Pages 기반 정적 웹사이트
- Markdown 기반 게시글 작성
- 디렉터리 기반 콘텐츠 관리
- YAML 기반 웹사이트 설정
- Git push 기반 자동 배포
- 별도의 백엔드, 데이터베이스, 관리자 페이지 없음
- 외부 의존성 최소화
- 콘텐츠와 프런트엔드의 독립성 보장

# 2. 프로젝트 디렉터리 구조

```text
tech-blog/
├── posts/
│   ├── Backend/
│   │   ├── 2026-12-01-fastapi-intro/
│   │   │   ├── config.yaml
│   │   │   ├── content.md
│   │   │   └── content/
│   │   │       ├── architecture.svg
│   │   │       └── screenshot.png
│   │   │
│   │   └── 2026-12-03-signup/
│   │       ├── config.yaml
│   │       ├── content.md
│   │       └── content/
│   │
│   ├── DeepLearning/
│   │   └── 2026-12-05-optimizer/
│   │       ├── config.yaml
│   │       ├── content.md
│   │       └── content/
│   │
│   └── LLM/
│       └── 2026-12-07-paged-attention/
│           ├── config.yaml
│           ├── content.md
│           └── content/
│
├── src/
├── public/
├── blog.config.yaml
└── .github/
    └── workflows/
        └── deploy.yml
```

| 디렉터리 및 파일 | 역할 |
|---|---|
| `posts/` | 블로그 콘텐츠 전체 |
| `src/` | 웹사이트 소스 코드 |
| `public/` | 프로필 이미지, favicon 등 공통 리소스 |
| `blog.config.yaml` | 블로그 전체 설정 |
| `.github/` | GitHub Actions 배포 설정 |

`src/` 내부 구조는 구현 단계에서 결정한다.

# 3. 콘텐츠 관리 규격

## 3.1. 게시글 디렉터리

```text
posts/{category}/{YYYY-MM-DD-slug}/
├── config.yaml
├── content.md
└── content/
```

디렉터리 명명 규칙을 강제한다.

| 정보 | 결정 기준 | 예시 |
|---|---|---|
| 카테고리 | 상위 디렉터리명 | `DeepLearning` |
| 작성일 | 디렉터리명 앞 10자리 | `2026-12-05` |
| 게시글 식별자 | 날짜 이후 문자열 | `optimizer` |
| URL | 카테고리 및 식별자 | `/deeplearning/optimizer/` |

별도의 카테고리 등록 파일이나 게시글 목록 관리 파일은 작성하지 않는다.

## 3.2. config.yaml

게시글별 설정과 검색엔진 노출을 위한 정보만 관리한다.

```yaml
title: "Adam Optimizer의 동작 원리"

description: >
  SGD와 Momentum부터 Adam Optimizer까지
  수식과 PyTorch 구현을 통해 알아본다.

tags:
  - PyTorch
  - Optimization
  - Deep Learning

seo_title: "Adam Optimizer 동작 원리 및 PyTorch 구현"
```

| 필드 | 필수 | 용도 |
|---|---|---|
| `title` | O | 게시글 제목 |
| `description` | O | 게시글 요약 및 검색 결과 설명 후보 |
| `tags` | X | 태그 분류 |
| `seo_title` | X | 검색엔진용 제목, 기본값은 title |

## 3.3. content.md

일반적인 Markdown 문법으로 작성한다.

```markdown
## 1. SGD의 한계

기존 SGD의 업데이트 수식은 다음과 같다.

$$
\theta_{t+1} = \theta_t - \eta \nabla L(\theta_t)
$$

![Loss Curve](./content/images/loss_curve.png)

## 2. Adam Optimizer

![Architecture](./content/diagrams/adam.svg)

[실험 노트북](./content/experiment.ipynb)
```

- 별도의 메타데이터 문법 불필요
- HTML 및 CSS 작성 불필요
- 상대경로 기반 리소스 참조
- 일반 Markdown 에디터와 호환
- 코드 블록, 수식, 표, 이미지, Mermaid 지원

## 3.4. content/

게시글에 종속된 리소스를 자유롭게 관리한다.

```text
content/
├── images/
│   ├── figure1.png
│   └── figure2.webp
├── diagrams/
│   └── architecture.svg
├── experiment.ipynb
└── example.py
```

내부 디렉터리 구조에는 제약을 두지 않는다.

# 4. 블로그 전체 설정

**`blog.config.yaml`**

```yaml
site:
  title: "Yoosung's Dev Blog"
  description: "개발과 공부의 기록"
  language: "ko"

author:
  name: "정유성"
  github: "https://github.com/yoosung5480/"
  portfolio: "https://yoosung5480.github.io/portfolio/"

posts:
  perPage: 10
  sortBy: date
  sortOrder: desc

navigation:
  previousNext: category

sidebar:
  categories: true
  archives: true
  tags: true

rendering:
  math: true
  mermaid: true
  toc: true
  codeCopy: true
```

블로그 전체에 적용되는 정책은 이 파일에서 관리한다.

설정값을 변경하면 프런트엔드 소스 코드 수정 없이 웹사이트에 반영되어야 한다.

# 5. 콘텐츠 자동 반영 요구사항

구체적인 구현 방법은 지정하지 않는다.

| 사용자 행동 | 기대 결과 |
|---|---|
| 새로운 카테고리에 게시글 추가 | 사이드바에 카테고리 자동 생성 |
| 게시글 추가 | 메인 페이지 및 카테고리 목록에 자동 등록 |
| 게시글 삭제 | 해당 게시글과 관련된 목록 자동 갱신 |
| 게시글 이동 | 카테고리 자동 변경 |
| 디렉터리 날짜 변경 | 정렬 및 Archives 자동 갱신 |
| `config.yaml` 변경 | 게시글 정보 및 SEO 설정 반영 |
| `content.md` 변경 | 게시글 본문 반영 |
| `content/` 변경 | 게시글 리소스 반영 |
| `blog.config.yaml` 변경 | 웹사이트 전체 설정 반영 |

모든 게시글은 동일 카테고리 내 작성일 순서에 따라 이전 글과 다음 글이 자동으로 연결되어야 한다.

**개발자가 별도의 인덱스, JSON, 라우팅 정보, 사이드바 목록을 관리할 필요가 없어야 한다.**

# 6. 페이지 및 라우팅 설계

| URL | 페이지 |
|---|---|
| `/` | 전체 게시글 최신순 |
| `/page/2/` | 게시글 목록 페이지네이션 |
| `/categories/` | 전체 카테고리 |
| `/categories/backend/` | Backend 게시글 목록 |
| `/backend/fastapi-intro/` | 개별 게시글 |
| `/archives/` | 전체 날짜별 기록 |
| `/archives/2026/12/` | 월별 게시글 |
| `/tags/pytorch/` | 태그별 게시글 |
| [About ↗](https://github.com/yoosung5480/) | GitHub 프로필 외부 링크 |

별도의 About 페이지는 생성하지 않는다.

# 7. SEO 요구사항

- 검색엔진이 게시글 제목과 본문을 읽을 수 있어야 한다.
- 게시글별 제목 및 설명이 검색엔진 메타데이터에 반영되어야 한다.
- SNS 링크 공유 시 게시글 정보가 표시되어야 한다.
- 게시글 추가 및 삭제에 따라 사이트맵이 자동 갱신되어야 한다.
- 각 게시글은 고유한 URL을 가져야 한다.

---

# 8. 최종 관리 범위

이 테크 블로그의 이용자는 결국 아래 파일만 관리하고 내용을 업로드한다.

```text
blog.config.yaml              # 블로그 전체 설정

posts/{category}/{date-slug}/
├── config.yaml               # 게시글 설정
├── content.md                # 게시글 본문
└── content/                  # 게시글 리소스
```

이외의 프레임워크 선정, 렌더링 방식, 파싱 방식, 인덱싱 방식, 내부 자료구조 등은 구현 Agent의 판단에 맡긴다.

**설계의 핵심은 디렉터리 자체가 콘텐츠 관리의 기준이라는 것이다.** 
