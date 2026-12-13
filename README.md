# C언어 비급서

브라우저에서 C를 배우는 성장형 픽셀 RPG입니다. 레슨을 읽고, 퀴즈를 풀고, C 코드를 직접 써서 미션을 통과하고, 장 끝에서 보스와 싸웁니다.

**바로 하기: <https://mh2945.github.io/c-learning-game/>**

설치도 가입도 없습니다. 처음 열 때 컴파일러까지 약 29MB를 받고, 다음부터는 바로 열립니다. 코드를 직접 쓰므로 키보드가 있는 컴퓨터가 좋습니다. Chrome, Edge, Firefox, Safari에서 확인했습니다.

지금은 1~22장(프로그램 구조, 변수, 연산자, 입력, 조건문, 반복문, 갈래와 형 변환, 배열, 함수, 포인터, 포인터와 배열, 문자열, 문자열 함수, 변수의 수명과 재귀, 구조체, 열거형과 공용체, 동적 메모리, 함수 포인터, 연결 리스트, 전처리기, 여러 파일로 나누기, 파일 입출력)을 처음부터 끝까지 할 수 있습니다. 서버가 없습니다. 쓴 코드는 브라우저 안의 WebAssembly clang이 컴파일하고 실행하며, 코드와 진행도는 어디로도 보내지 않습니다.

## 내 컴퓨터에서 실행하기

Node.js 26 이상이 필요합니다.

```sh
npm install
npm run dev
```

그다음 <http://127.0.0.1:5173>을 엽니다. 처음 열 때는 컴파일러를 불러오느라 잠시 걸립니다.

진행도는 브라우저의 localStorage에 저장됩니다. 주소마다 따로 저장되므로 공개된 주소, `localhost:5173`, `127.0.0.1:5173`의 진행도는 서로 다릅니다. 옮기려면 제목 화면의 **세이브 내보내기**와 **세이브 가져오기**를 씁니다.

## 검사하기

| 명령 | 하는 일 |
|---|---|
| `npm run check` | 린트, 타입 검사, 단위 테스트, 콘텐츠 검증, 독창성 검사를 차례로 돌립니다 |
| `npm run e2e` | Microsoft Edge로 게임을 실제로 합니다. 컴퓨터에 설치된 Edge를 쓰고, 5173 포트에 개발 서버가 떠 있으면 그대로 씁니다 |
| `npm run verify:content` | 모든 문항과 미션의 코드를 실제로 컴파일하고 실행해 정답을 확인합니다 |

합치기 전에는 `check`와 `e2e`가 모두 통과해야 합니다. PR을 올리면 GitHub Actions(`.github/workflows/check.yml`)도 같은 두 검사를 돌립니다. main에 합쳐질 때마다 콘텐츠 검사의 결과를 저장해 두므로(`content-cache.yml`), PR에서는 바뀐 문항만 다시 실행합니다. Firefox와 Safari는 배포 전에 Actions의 `browsers`를 손으로 돌려 확인합니다. 배포는 Actions의 `pages`를 손으로 시작할 때만 나갑니다([ADR-0005](docs/adr/0005-public-repo-github-pages.md)). 독창성 검사는 참고 PDF가 있는 컴퓨터에서만 실제로 비교하고, 없으면 경고를 남기고 건너뜁니다.

## 구조

| 폴더 | 내용 |
|---|---|
| `packages/core` | 성장, 전투, 채점, 복습, 저장 규칙입니다. 화면과 실행기를 모릅니다 |
| `packages/content` | 장마다의 레슨, 퀴즈, 미션, 보스, 서막(`chapters/`)과 이를 검사하고 묶는 도구입니다 |
| `packages/runner` | C 코드를 컴파일하고 실행하는 WebAssembly 실행기입니다 |
| `apps/web` | React 화면과 픽셀 전투 무대입니다. `src/vendor/pixelfx`는 외부 코드라서 고치지 않습니다 |

## 문서

- [설계 문서](docs/superpowers/specs/2026-12-06-c-learning-game-design.md): 목표, 규칙, 채점, 저장
- [커리큘럼](docs/curriculum.md): 장별 주제와 문항, 새 장을 쓰는 법
- [화면 방향](docs/design/2026-12-11-bigeupseo-direction.md): 세계관, 색, 픽셀 그림 규칙
- [결정 기록(ADR)](docs/adr/README.md): 기술 선택과 이유

## 콘텐츠를 쓸 때

- 「씹어먹는 C 언어」(modoocode)에서는 주제의 순서만 참고합니다. 설명, 예제, 문제는 모두 새로 씁니다.
- 참고 PDF는 저장소에 넣지 않습니다.
- 장, 문항, 미션의 ID는 세이브가 참조하므로 한 번 정하면 바꾸지 않습니다.

## 틀린 곳을 알리려면

설명이나 문제가 틀렸거나, 맞는 코드가 오답이 되면 [Issues](https://github.com/mh2945/c-learning-game/issues)에 적어 주십시오. 장과 문항의 이름, 낸 코드를 함께 적으면 빨리 찾습니다.

## 라이선스

| 무엇 | 라이선스 |
|---|---|
| 코드, 그리고 레슨과 문제에 나오는 C 예제 코드 | [MIT](LICENSE) |
| 레슨, 문항, 미션, 이야기의 글과 게임 속 그림, `docs/`의 문서 | [CC BY-NC-SA 4.0](LICENSE-CONTENT): 출처를 밝히고, 상업적이지 않게, 같은 조건으로 나눕니다 |
| 컴파일러, 글꼴, 픽셀 효과, npm 꾸러미 | 저마다의 라이선스: [`apps/web/public/licenses`](apps/web/public/licenses), 게임에서는 제목 화면의 **이 게임에 쓴 것들** |

`docs/superpowers/컨셉아트.png`는 기획할 때 본 그림이고, 위 라이선스에 들지 않습니다.
