- 실습 저장소 [yoosung5480/github_actions_ssh_test](https://github.com/yoosung5480/github_actions_ssh_test)

깃허브 액션으로 원격 SSH 서버에 접속해서 배시 스크립트를 실행하는 템플릿을 만들었다. 이번에는 `whoami`를 실행해 봤다.

## SSH 접속 정보

`appleboy/ssh-action`에 넘길 값은 네 가지다.

| 입력값 | 시크릿 이름 | 등록할 값 |
|---|---|---|
| `host` | `HOST` | 원격 서버 주소 |
| `username` | `USERNAME` | SSH 접속 계정 |
| `password` | `PASSWORD` | 계정 비밀번호 |
| `port` | `PORT` | SSH 포트 번호 |

## 원격 서버에 접속하기

### 워크플로우 추가

`github_actions_ssh_test/.github/workflows/ssh_action_study.yml` 파일을 추가했다. push할 때마다 원격 서버에서 실행할 명령어를 `script`에 적었다.

```yaml
name: Remote SSH Command
on: [push]
jobs:
  build:
    name: Build
    runs-on: ubuntu-latest
    steps:
      - name: Execute remote SSH commands using password
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.HOST }}
          username: ${{ secrets.USERNAME }}
          password: ${{ secrets.PASSWORD }}
          port: ${{ secrets.PORT }}
          script: whoami
```

### 시크릿 등록

저장소의 `Settings → Secrets and variables → Actions`에서 `New repository secret`을 누른다.

![Actions의 Repository secrets와 New repository secret 버튼](./content/image.png)

`Name`에 `HOST`, `Secret`에 서버 주소를 입력한다. 같은 방법으로 `USERNAME`, `PASSWORD`, `PORT`도 등록한다.

![HOST, PASSWORD, PORT, USERNAME을 등록한 화면](./content/image-1.png)

### 실행 결과

push한 뒤 `Actions → Remote SSH Command → Build`에서 실행 로그를 확인했다.

![원격 SSH 명령 실행에 성공한 Build 로그](./content/image-2.png)

## 회고

`whoami`를 실행했는데 로그 67번째 줄에 계정 이름이 `***`로 찍혔다. 두 줄 아래에 `Successfully executed commands to all hosts.`가 떠서 원격 서버에서 명령이 실행된 걸 확인했다.
