- 실습 저장소 [yoosung5480/github_actions_test](https://github.com/yoosung5480/github_actions_test)
- 참고 자료 [GitHub Actions 모음](https://github.com/marketplace/actions/)

깃허브 정적 웹페이지를 깃허브 Actions로 배포하고 그 템플릿을 남기고자 한다.

`github_actions_test`의 `main` 브랜치에 push할 때마다 `test_web`을 빌드해서 GitHub Pages에 올려 봤다.

## 깃허브 액션 구성요소

이번에는 깃허브에서 제공해 주는 우분투 컴퓨터에서 리눅스 명령어를 실행해 봤다.

- Event는 워크플로우를 실행할 조건이다. 여기서는 `main` 브랜치에 push하는 경우다.
- Workflow에는 이벤트가 발생했을 때 어떤 일을 할지 적는다. 하나 이상의 job을 수행한다.
  - 각 job은 각각의 runner에서 실행된다. 기본적으로 job들은 병렬로 실행된다.
  - 한 job 안에서는 step을 적은 순서대로 실행한다.
    - `run`에 실행할 명령어를 적는다.
    - `uses`로 `actions/checkout` 같은 action을 가져다 쓴다. 라이브러리처럼 생각하면 된다.

## 간단한 워크플로우 생성

저장소 루트에 `.github/workflows/` 디렉토리를 만들고 그 안에 아래와 같이 yml 파일을 작성한다.

```yml
name : work1                # 워크플로우 이름
on:
  push:
    branches:               # 브랜치 설정
      - main
jobs:                       # job선언
  hello1:                   # job중, hello1 실행.
    runs-on : ubuntu-latest # 우분투 환경 설정
    steps:
      - name : sayHi        # 실행기능 이름
        run: echo "Hi"      # 실행기능 내용
      - name: Wait for 10 sec
        run : sleep 10
      - name: sayMyName
        run : echo "${{github.actor}}"
  hello2:
    runs-on : ubuntu-latest
    steps:
      - name : sayHi
        run: echo "Hi"
      - name: Wait for 20 sec
        run : sleep 20
      - name: sayMyName
        run : echo "${{github.actor}}"
```

위 워크플로우는 20초 + 10초, 총 30초가 걸려서 실행됐을까? 정답은 아니요.

`hello1`과 `hello2`는 별개의 job이라 두 번의 대기 시간이 겹칠 수 있다. 순서대로 실행하려면 한 job 안에 `sleep 10`과 `sleep 20`을 각각의 step으로 적으면 된다.

## GitHub Pages에 배포하기

### 디렉토리 구조

```text
github_actions_test/
├── .github/
│   └── workflows/
├── imgs/
├── test_web/
│   ├── public/
│   │   ├── assets/
│   │   │   ├── fonts/
│   │   │   ├── landis/
│   │   │   ├── myth/
│   │   │   └── science/
│   │   ├── network.css
│   │   ├── science.css
│   │   └── styles.css
│   ├── src/
│   │   ├── App.jsx
│   │   ├── ScienceStudy.jsx
│   │   ├── SocialNetwork.jsx
│   │   ├── main.jsx
│   │   └── presentation.js
│   ├── README.md
│   ├── index.html
│   ├── server.mjs
│   └── vite.config.js
├── CI_CD.md
└── README.md
```

### `test_web/index.html`과 `test_web/dist/index.html`

| 파일 | 실제로 불러오는 코드 | 역할 |
|---|---|---|
| `test_web/index.html` | `/src/main.jsx` | Vite가 개발 서버를 띄우거나 빌드를 시작할 때 읽는 원본 |
| `test_web/dist/index.html` | `./assets/index-BjWNguXu.js` | 방문자의 브라우저가 빌드된 JavaScript를 불러오는 배포용 HTML |

`npm run build`를 하면 Vite가 원본 HTML을 읽고, JSX를 브라우저용 JS로 변환한 뒤, 그 JS를 가리키도록 바꾼 HTML을 `dist/index.html`에 쓴다.

그래서 `actions/upload-pages-artifact`에 빌드 결과가 있는 폴더를 지정했다.

```yaml
with:
  path: ./test_web/dist
```

| 러너에서 만든 파일 | 방문자가 요청하는 주소 |
|---|---|
| `test_web/dist/index.html` | `/github_actions_test/` |
| `test_web/dist/assets/index-BjWNguXu.js` | `/github_actions_test/assets/index-BjWNguXu.js` |

### 깃허브 페이지 설정

저장소의 `Settings → Pages`에서 `Build and deployment → Source`를 `GitHub Actions`로 설정했다.

![GitHub Actions를 선택한 Source 설정과 배포된 사이트 주소](./content/pages-settings.png)

실습할 때의 `Settings → Actions → General → Workflow permissions` 설정이다.

![실습 저장소의 Workflow permissions 설정](./content/workflow-permissions.png)

### 배포 워크플로우

`github_actions_test/.github/workflows/deploy_study.yml`에 아래 내용을 작성했다.

`package.json`이 `test_web` 안에 있어서 `npm ci`와 `npm run build`에 각각 `working-directory: ./test_web`을 지정했다.

```yaml
name: Deploy test_web                # GitHub Actions 탭에 보일 워크플로우 이름

on:                                  # 언제 실행할지 지정
  push:                              # GitHub에 push가 들어왔을 때
    branches: [main]                 # 대상 브랜치가 main이면 실행

permissions:                         # 이 워크플로우에 부여할 권한
  contents: read                     # 저장소 코드를 읽을 수 있음
  pages: write                       # GitHub Pages에 배포할 수 있음
  id-token: write                    # 배포 주체를 증명할 OIDC 토큰을 요청할 수 있음

jobs:                                # 실행할 job 목록
  build:                            # 이 job의 ID. 이름은 직접 정할 수 있음
    runs-on: ubuntu-latest           # GitHub가 준비한 임시 Ubuntu 러너에서 실행
    steps:                           # 아래 단계들을 같은 러너에서 위에서부터 실행
      - name: 저장소 코드 가져오기
        uses: actions/checkout@v7    # 이번 커밋의 저장소 파일을 러너 작업 폴더에 받음

      - name: Node.js 준비
        uses: actions/setup-node@v7  # Node.js 실행 환경을 준비하는 액션
        with:                        # 바로 위 액션에 전달할 입력값
          node-version: 'lts/*'      # LTS 버전 사용. 프로젝트 지정 버전이 있으면 그 값 사용

      - name: 의존성 설치
        working-directory: ./test_web  # 이 step의 명령을 test_web/ 안에서 실행
        run: npm ci                    # package-lock.json에 맞춰 의존성 설치

      - name: 정적 사이트 빌드
        working-directory: ./test_web  # 각 run step의 작업 폴더는 따로 지정
        run: npm run build             # package.json의 build 스크립트 실행

      - name: 빌드 결과 업로드
        uses: actions/upload-pages-artifact@v5
        with:
          path: ./test_web/dist      # 이 폴더의 내용이 배포될 사이트의 루트가 됨


  deploy:                            # 이 job의 ID. 이름은 직접 정할 수 있음
    # Add a dependency to the build job
    needs: build
    runs-on: ubuntu-latest           # GitHub가 준비한 임시 Ubuntu 러너에서 실행

    environment:                     # 이 job의 배포 환경 설정
      name: github-pages             # GitHub의 github-pages 환경에 배포 기록을 남김
      url: ${{ steps.deployment.outputs.page_url }}  # 배포 결과 URL을 GitHub 화면에 표시

    steps:                           # 아래 단계들을 같은 러너에서 위에서부터 실행
      - name: GitHub Pages에 배포
        id: deployment               # 위의 steps.deployment가 참조하는 step ID
        uses: actions/deploy-pages@v5  # 업로드한 artifact를 실제 사이트에 게시
```

`main` 브랜치에 push하고 `Actions → Deploy test_web`에서 `build`와 `deploy`를 확인한다. 배포된 페이지는 `Settings → Pages → Visit site`에서 열어 볼 수 있다.

## 회고

처음에는 빌드와 배포를 하나의 job에 넣었다. 배포에 실패해서 다시 실행했더니 빌드와 업로드까지 반복됐다. 같은 이름의 artifact가 두 개 생겨서 배포할 파일을 정할 수 없었다.

그래서 빌드와 업로드는 `build`로, 배포는 `deploy`로 나눴다. 두 job이 동시에 실행되지 않도록 `deploy`에 `needs: build`를 추가했다.

이제 배포만 실패하면 `Re-run failed jobs`로 `deploy`만 다시 실행할 수 있다. 앞에서 올린 파일을 그대로 쓴다.
