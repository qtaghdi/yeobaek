# 없는 경로가 왜 404 대신 500을 반환할까요?

작성자 검토용 초안. 공개 글과 목차에는 아직 추가하지 않습니다.

문서 사이트를 배포한 뒤 대표 페이지와 검색, 사이트맵까지 모두 열리는 걸 확인했습니다. 그런데 주소에 오타를 하나 넣어 보니 404가 아니라 500이 나옵니다. 없는 글을 요청했을 뿐인데 서버 오류 화면이 뜬 겁니다.

이런 상황에서는 빌드가 잘못됐다고 생각하기 쉽습니다. 근데 이미 있는 페이지는 정상적으로 열립니다. 그러면 먼저 질문을 조금 바꿔야 합니다. **없는 경로를 처리하는 과정에서만 실행되는 코드는 무엇일까요?**

## 정상 경로와 없는 경로를 같이 눌러 봅시다

아래 명령은 제가 만든 [Rust with TypeScript](https://github.com/qtaghdi/rust-with-typescript) 사이트의 현재 응답을 비교합니다. 실행 시점과 배포 상태에 따라 결과는 달라질 수 있습니다.

```bash
origin='https://rust-with-typescript.qtaghdi.workers.dev'

for path in / /sitemap-index.xml /sitemap.xml /ko/not-found-check/; do
  curl -sS -o /dev/null \
    -w '%{http_code}\t%{content_type}\t%{url_effective}\n' \
    "${origin}${path}"
done
```

2026년 12월 7일에 확인한 결과는 다음과 같았습니다.

| 요청                   | 상태 | Content-Type      |
| ---------------------- | ---: | ----------------- |
| `/`                    |  200 | `text/html`       |
| `/sitemap-index.xml`   |  200 | `application/xml` |
| `/sitemap.xml`         |  404 | `text/html`       |
| `/ko/not-found-check/` |  404 | `text/html`       |

지금은 의도한 대로 동작합니다. 하지만 수정 전에는 존재하지 않는 영어·한국어 문서 경로와 `/sitemap.xml`이 모두 Cloudflare 오류 1101과 HTTP 500을 반환했습니다. 이 과거 결과는 [이슈 #39](https://github.com/qtaghdi/rust-with-typescript/issues/39)에 남긴 운영 환경 검증 기록이고, 위 표는 수정 후 다시 확인한 현재 결과입니다.

여기서 눈여겨볼 점이 하나 있습니다. 설정된 사이트맵인 `/sitemap-index.xml`은 수정 전에도 열렸습니다. 없는 `/sitemap.xml`에서만 오류가 났습니다. 정상 응답 몇 개만 확인했다면 문제를 발견하기 어려웠던 이유입니다.

## 404와 500은 실패의 위치가 다릅니다

[HTTP 표준](https://www.rfc-editor.org/rfc/rfc9110.html#name-404-not-found)에서 404는 서버가 대상 리소스의 현재 표현을 찾지 못했다는 뜻입니다. 반면 [500](https://www.rfc-editor.org/rfc/rfc9110.html#name-500-internal-server-error)은 요청을 처리하지 못하게 만든 예상하지 못한 서버 상태를 뜻합니다.

없는 주소를 요청하는 건 웹에서 충분히 예상할 수 있는 입력입니다. 사용자가 주소를 잘못 입력할 수도 있고, 예전에 공유된 링크가 더 이상 존재하지 않을 수도 있습니다. 이때 서버가 404 문서를 반환한다면 요청은 실패했지만 처리 흐름은 성공한 셈입니다.

반대로 404 문서를 만들거나 전달하는 코드가 실행 중에 예외를 던지면 결과는 500이 됩니다. 요청한 글이 없다는 사실은 같아도, 서버가 그 사실을 정상적으로 설명하지 못한 겁니다. Cloudflare 문서에서도 오류 1101은 Worker에서 런타임 JavaScript 예외가 발생했을 때 주로 나타나며 HTTP 500으로 기록됩니다.

| 요청 처리 단계          | 정상 경로                 | 없는 경로                        |
| ----------------------- | ------------------------- | -------------------------------- |
| 리소스 탐색             | 페이지나 정적 파일을 찾음 | 일치하는 리소스가 없음           |
| 다음 동작               | 찾은 응답을 반환          | 폴백이 404 응답을 준비           |
| 필요한 의존성           | 페이지 렌더링에 필요한 값 | 404 파일을 읽을 정적 자산 바인딩 |
| 의도한 결과             | 200                       | 404                              |
| 폴백이 예외를 던진 결과 | 해당 없음                 | 500                              |

이 표는 이번 사례의 흐름을 단순화한 설명입니다. 모든 Worker나 프레임워크가 같은 순서로 동작한다는 뜻은 아닙니다.

## 정적 파일은 열리는데 바인딩은 왜 필요했을까요?

이 사이트의 `wrangler.toml`에는 이미 빌드 결과 디렉터리가 지정되어 있었습니다.

```toml
[assets]
directory = "dist"
```

Cloudflare Workers는 기본적으로 요청과 일치하는 정적 자산이 있으면 Worker 코드를 실행하기 전에 그 파일을 제공할 수 있습니다. 그래서 정상 페이지와 사이트맵이 열렸다는 사실만으로 Worker 코드 안에서도 정적 자산에 접근할 수 있다고 판단하기 쉽습니다.

하지만 두 경로는 같은 계약이 아닙니다. Worker 코드에서 `env.ASSETS.fetch(request)`를 호출하려면 설정에 자산 바인딩을 명시해야 합니다. Cloudflare의 [정적 자산 바인딩 문서](https://developers.cloudflare.com/workers/static-assets/binding/)는 `binding = "ASSETS"`를 추가하면 해당 자산이 `env.ASSETS`로 노출된다고 설명합니다.

이번 Astro Cloudflare 출력의 폴백은 없는 요청을 처리할 때 이 바인딩을 사용했습니다. 그런데 설정에는 디렉터리만 있고 바인딩이 없었습니다. 정적 파일과 일치하는 정상 요청은 Worker 바깥의 자산 처리 경로에서 응답할 수 있었지만, 폴백에 들어온 요청은 사용할 수 없는 `env.ASSETS`에 접근하다 예외를 냈습니다. Cloudflare Pages의 [고급 모드 문서](https://developers.cloudflare.com/pages/functions/advanced-mode/)에도 Workers는 기본 `ASSETS` 바인딩을 제공하지 않으며, 바인딩 없이 `env.ASSETS.fetch(request)`를 호출하면 500이 된다고 명시되어 있습니다.

그러니까 이번 500의 원인은 없는 경로 자체가 아니었습니다. **없는 경로를 설명하는 코드가 필요로 하는 의존성을 배포 설정에서 제공하지 않은 것**이 원인이었습니다.

## 설정 한 줄보다 요청 계약을 먼저 고칩니다

[PR #40](https://github.com/qtaghdi/rust-with-typescript/pull/40)에서는 자산 디렉터리 설정에 바인딩을 추가했습니다.

```toml
[assets]
directory = "dist"
binding = "ASSETS"
```

이 한 줄로 Worker의 폴백이 정적 자산 응답을 다시 가져올 수 있게 됐습니다. 다만 설정만 보고 작업을 끝내지는 않았습니다. 같은 문제가 돌아오지 않게 하려면 어떤 요청을 어떤 상태와 형식으로 돌려줘야 하는지 검증할 필요가 있었습니다.

추가한 [라우팅 스모크 테스트](https://github.com/qtaghdi/rust-with-typescript/blob/618ff78ca0b3d3ba7df376dca1caa5eebb3ff3fe/scripts/verify-worker-routes.mjs)는 로컬 `wrangler dev` 서버에 다음 요청을 보냅니다.

| 범위             | 대표 요청                                    | 확인하는 계약                |
| ---------------- | -------------------------------------------- | ---------------------------- |
| 문서             | `/`, `/ko/ch3-ownership/`                    | 200과 HTML                   |
| 검색·크롤링      | `/search-index.json`, `robots.txt`, 사이트맵 | 200, Content-Type, 핵심 본문 |
| 소유권 검증 파일 | Google 검증 파일                             | 200과 원본의 정확한 본문     |
| 없는 문서        | 영어·한국어 미존재 경로                      | 404와 HTML                   |
| 없는 메타데이터  | `/sitemap.xml`                               | 404와 HTML                   |

왜 이렇게 여러 경로를 같이 볼까요? 없는 경로만 404로 만드는 가장 단순한 방법은 Worker가 처리하지 못한 모든 요청에 404를 반환하는 것입니다. 그러면 폴백 테스트는 통과하더라도 실제 한국어 문서나 검색 인덱스까지 깨질 수 있습니다. 반대로 루트 페이지만 200인지 확인하면 이번처럼 실패 경로에만 숨어 있는 설정 누락을 놓칩니다.

상태 코드만으로도 부족한 경우가 있습니다. `/sitemap-index.xml`이 200이어도 HTML 오류 문서가 잘못 반환될 수 있고, 소유권 검증 파일은 공백 하나가 달라져도 원래 계약을 만족하지 못할 수 있습니다. 그래서 테스트는 상태 코드와 Content-Type을 함께 보고, 사이트맵의 루트 요소와 검증 파일의 정확한 본문도 확인합니다.

이 테스트는 빌드가 성공했는지를 다시 검사하는 테스트가 아닙니다. 빌드 결과를 실제 Worker 런타임과 비슷한 환경에서 제공했을 때, 공개 URL의 요청과 응답 계약이 유지되는지를 확인합니다.

## 어디까지 검증했다고 말할 수 있을까요?

로컬 `wrangler dev` 테스트가 통과해도 운영 배포까지 자동으로 증명되는 건 아닙니다. 배포된 설정과 자산 버전, 실제 도메인 라우팅은 별도로 확인해야 합니다. 이번에는 배포 후 이슈에 기록된 36개 사이트맵 URL이 200인지 확인했고, 없는 영어·한국어 경로와 `/sitemap.xml`이 404로 바뀐 것도 다시 확인했습니다.

또 `binding = "ASSETS"`가 모든 Astro와 Cloudflare 프로젝트의 정답인 것도 아닙니다. Cloudflare의 자산 라우팅 설정, Worker를 먼저 실행하는 규칙, SPA 폴백, 어댑터 버전에 따라 필요한 구성이 달라집니다. 중요한 건 설정 이름을 외우는 것보다 실제 생성된 Worker가 실패 경로에서 어떤 바인딩을 읽는지 확인하는 일입니다.

마지막으로 404가 됐다고 검색 노출 문제가 모두 해결되는 것도 아닙니다. 사이트맵 등록과 검색 엔진의 재처리는 별도 과정입니다. 이번 테스트가 보장하는 건 요청한 리소스가 있을 때는 올바른 형식으로 응답하고, 없을 때는 서버 예외가 아니라 404로 설명한다는 데까지입니다.

처음 질문으로 돌아가 보겠습니다. 없는 경로가 404 대신 500을 반환했다면, 없는 파일만 찾지 말고 **그 파일이 없을 때 처음 실행되는 폴백과 의존성**을 확인해야 합니다. 정상 경로와 실패 경로를 한 표에 놓고 비교하면 빌드는 성공했지만 오류 처리만 깨진 상태를 훨씬 빨리 찾을 수 있습니다.

## 참고 자료

- [Rust with TypeScript #39: 없는 Worker 경로의 500 재현과 배포 후 검증](https://github.com/qtaghdi/rust-with-typescript/issues/39)
- [Rust with TypeScript #40: 정적 자산 바인딩과 라우팅 스모크 테스트](https://github.com/qtaghdi/rust-with-typescript/pull/40)
- [Cloudflare Workers: 정적 자산의 설정과 바인딩](https://developers.cloudflare.com/workers/static-assets/binding/)
- [Cloudflare Workers: 정적 자산 라우팅](https://developers.cloudflare.com/workers/static-assets/)
- [Cloudflare: 오류 1101](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1101/)
- [RFC 9110: 404 Not Found와 500 Internal Server Error](https://www.rfc-editor.org/rfc/rfc9110.html#name-404-not-found)

---

작성자 검토 메모: 2026년 12월 7일 최신 `qtaghdi/rust-with-typescript` main의 `wrangler.toml`, 라우팅 스모크 테스트와 #39, #40을 대조했습니다. 운영 사이트에서 `/`와 `/sitemap-index.xml`의 200, `/sitemap.xml`과 `/ko/not-found-check/`의 404 및 Content-Type을 직접 확인했습니다. 과거 500과 36개 사이트맵 URL 검증은 #39에 공개된 결과만 인용했고 다시 발생한 것처럼 표현하지 않았습니다. 기존 `architecture/delivery` 글은 배포 산출물과 리비전 불일치를 다루고 있어, 이 초안은 런타임 폴백과 요청 계약에 집중했습니다. 표만으로 분기와 검증 범위를 이해할 수 있어 별도 도식이나 조작 예제는 추가하지 않았습니다. 공개 전에는 작성자가 1인칭 서술 범위와 제목을 검토하고, Cloudflare 및 Astro 어댑터 버전이 바뀌었다면 현재 생성 코드를 다시 확인해야 합니다.
