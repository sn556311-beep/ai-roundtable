# 🤖 AI 단톡방 (AI Roundtable)

토론 주제 하나를 던지면 **GPT · Claude · Gemini**가 라운드별로 서로의 말을 듣고 반박하며 토론하고,
**진행자(Chair)**가 핵심 결론 · 합의점 · 갈린 지점 · 남은 리스크 · 다음 행동을 정리해 주는 모바일 우선 웹앱 MVP입니다.
정리된 요약은 **"요약 복사 (피클에 던지기)"** 한 번으로 Markdown 클립보드에 복사됩니다.

- Next.js 15 (App Router) · TypeScript · Tailwind CSS · lucide-react
- 백엔드는 Next.js Route Handler 하나 (`POST /api/roundtable`) — OpenRouter Chat Completions 호출은 **서버에서만** 일어납니다.
- API 키가 없으면 자동으로 **데모 모드**(내장 한국어 예시 토론)로 동작해 배포 직후에도 전체 UI·애니메이션·복사 흐름을 그대로 테스트할 수 있습니다.

## 멤버 구성

| 멤버 | 역할 | 하는 일 |
| --- | --- | --- |
| **GPT** | 실용·구체안 | 실행 순서·기간·비용·지표를 붙인 구체안과 최소 실험 제안 |
| **Claude** | 분석·구조 | 논리 구조, 숨은 전제, 엣지 케이스, 측정 기준 점검 |
| **Gemini** | 비판·반박 | 악마의 변호인 — 맹점·과장·반례·실패 시나리오와 대안 제시 |
| **진행자 (Chair)** | 최종 정리 | 토론 전체를 JSON으로 정리 (`oneLine / conclusion / agreements / disagreements / risks / nextActions`) |

화면에서 할 수 있는 것:

- 참여 멤버 토글 (최소 2명, 토론자 최소 1명)
- 토론 라운드 1~3 선택 (1: 입장만 · 2: 입장→반박 · 3: 입장→반박→최종 절충)
- **무료 모델만 (:free)** 토글 — OpenRouter `:free` 모델로 ₩0 토론
- 빠른 주제 칩, 타이핑 애니메이션, 말풍선 순차 공개, 요약 카드, Markdown 복사

## Vercel 배포 — 3단계

1. **Import** — [vercel.com/new](https://vercel.com/new) → GitHub 저장소 `sn556311-beep/ai-roundtable` 선택 → Import.
   (프레임워크는 Next.js로 자동 인식되며 빌드 설정은 건드리지 않아도 됩니다.)
2. **(선택) `OPENROUTER_API_KEY` 추가** — Project → Settings → Environment Variables →
   `OPENROUTER_API_KEY` = 발급받은 키([openrouter.ai/keys](https://openrouter.ai/keys)) → Save.
   **비워 두면 데모 모드**로 배포됩니다. 키는 서버 라우트에서만 읽고 브라우저로 내려가지 않습니다.
3. **Deploy** — Deploy 버튼을 누르고 완료되면 배포 URL을 엽니다. (키를 나중에 추가하면 Redeploy 한 번)

### 무료 vs 유료 모델 토글

- 기본(토글 OFF): 저렴하고 빠른 유료 모델 — 1회 토론 비용이 몇 원~수십 원 수준.
  기본값: `openai/gpt-6-luna`, `anthropic/claude-haiku-5.5`, `google/gemini-3.5-flash-lite`, 진행자 `anthropic/claude-haiku-5.5`.
- **무료 모델만 (:free)** (토글 ON): OpenRouter 무료 모델 — `z-ai/glm-5.3:free`, `nvidia/nemotron-3-ultra-550b-a55b:free`,
  `google/gemma-4-31b-it:free`, 진행자 `prime-intellect/intellect-4:free`.
  무료 모델은 품질이 낮고 OpenRouter의 일일/분당 요청 한도가 있어요(계정 크레딧에 따라 하루 수십 회).
- 두 모드 모두 `MODEL_GPT` / `MODEL_CLAUDE` / `MODEL_GEMINI` / `MODEL_CHAIR` (유료),
  `MODEL_GPT_FREE` / `MODEL_CLAUDE_FREE` / `MODEL_GEMINI_FREE` / `MODEL_CHAIR_FREE` (무료) 환경변수로 바꿀 수 있습니다.
- 모델 ID는 [https://openrouter.ai/api/v1/models](https://openrouter.ai/api/v1/models) 에서 확인하세요.
  위 기본값은 **2026-12-30 카탈로그 기준으로 실제 존재하는 ID**로 맞춘 것입니다
  (`anthropic/claude-3.5-haiku`, `google/gemini-2.0-flash-001` 은 카탈로그에서 빠져 있어 쓰지 않습니다).
  `:free` 모델은 자주 바뀌므로 404·오류가 나면 최신 목록에서 ID를 바꿔 넣으세요.
- 유료 모드에서 크레딧이 부족(402)하면 해당 역할을 그 자리에서 무료 모델로 바꿔 재시도하고, 화면에 안내 배너를 띄웁니다.

## 동작 방식 (`POST /api/roundtable`)

요청:

```json
{ "topic": "K-Pin 외국인 유입 전략", "members": ["gpt", "claude", "gemini", "chair"], "rounds": 2, "mode": "paid" }
```

- `members`: `gpt` | `claude` | `gemini` | `chair` 중 2명 이상 (생략 시 전원)
- `rounds`: 1~3 정수 (기본 2)
- `mode`: `"paid"`(기본) | `"free"`

처리 흐름:

1. 라운드 × 참여 토론자 순서로 **턴제 루프**: 각 모델은 시스템 프롬프트(역할) + 주제 + 지금까지의 발언(최근 6,000자로 제한) + 라운드 지시를 받고 한 번씩 발언합니다.
2. 모든 라운드가 끝나면 진행자가 토론 기록을 받아 JSON으로 최종 정리합니다. (코드 블록·여분 텍스트가 섞여도 JSON 부분만 추출하고, 실패하면 원문을 그대로 `raw`에 담습니다.)
3. 응답: `{ ok: true, isDemoMode, topic, mode, rounds, speakers, includeChair, turns: [...], summary: {...} | null, warnings: [...] }`
   실패 시: `{ ok: false, error: { code, message } }` — 스택 트레이스·업스트림 응답·키는 절대 내보내지 않습니다.
4. 방어 장치: 요청 검증(주제 3~500자), IP당 분당 요청 제한(기본 8회, 메모리 기반), 호출당 타임아웃(기본 18초),
   전체 시간 예산(기본 50초 — 초과하면 남은 발언을 생략하고 진행자 정리로 넘어감), 일시적 오류 1회 재시도.

`GET /api/roundtable` 은 서비스 상태(데모 모드 여부, 역할별 모델 ID, 제한값)만 돌려줍니다 — 키 값은 포함되지 않습니다.

## 로컬 실행

```bash
npm install
cp .env.example .env.local   # OPENROUTER_API_KEY 비워 두면 데모 모드
npm run dev                  # http://localhost:3000
```

검증 스크립트:

```bash
npm run typecheck            # tsc --noEmit
npm run build                # 프로덕션 빌드
```

빌드 후 데모 모드 스모크 테스트:

```bash
npm run start &
curl -s -X POST http://localhost:3000/api/roundtable \
  -H 'Content-Type: application/json' \
  -d '{"topic":"K-Pin 외국인 유입 전략","rounds":2,"mode":"free"}'
```

## 환경변수

| 이름 | 기본값 | 설명 |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | (없음) | 없으면 데모 모드. 서버에서만 사용 |
| `MODEL_GPT` / `MODEL_CLAUDE` / `MODEL_GEMINI` / `MODEL_CHAIR` | 유료 기본값 | 유료 모드 역할별 모델 |
| `MODEL_GPT_FREE` / `MODEL_CLAUDE_FREE` / `MODEL_GEMINI_FREE` / `MODEL_CHAIR_FREE` | 무료 기본값 | 무료 모드 역할별 모델 |
| `ROUNDTABLE_TIME_BUDGET_MS` | `50000` | 토론 전체 시간 예산(ms) |
| `ROUNDTABLE_CALL_TIMEOUT_MS` | `18000` | 모델 1회 호출 타임아웃(ms) |
| `ROUNDTABLE_RATE_LIMIT_PER_MINUTE` | `8` | IP당 분당 요청 수 |
| `OPENROUTER_API_BASE` | `https://openrouter.ai/api/v1` | (선택) OpenRouter 호환 프록시·로컬 모의 서버 주소. 보통은 비워 둠 |

## 폴더 구조

```
app/
  api/roundtable/route.ts   GET 상태 · POST 토론 라우트 (runtime=nodejs, maxDuration=60)
  layout.tsx · page.tsx · globals.css · icon.svg
components/
  RoundtableApp.tsx         상태 관리(설정 → 진행 → 순차 공개 → 요약) + 헤더 + 하단 바
  SetupPanel.tsx            주제·빠른 칩·멤버 토글·라운드·무료 토글
  ChatThread.tsx            주제 말풍선·라운드 구분선·발언 말풍선·타이핑 표시
  SummaryCard.tsx           진행자 정리 카드 + "요약 복사 (피클에 던지기)"
  MemberAvatar.tsx · InlineText.tsx
lib/
  types.ts · members.ts · models.ts · prompts.ts · openrouter.ts · roundtable.ts
  validate.ts · rate-limit.ts · demo.ts · export.ts
```

## 보안 메모

- 모든 OpenRouter 호출은 서버 라우트에서 `process.env.OPENROUTER_API_KEY`로만 이뤄집니다. 클라이언트 번들에 키가 들어가지 않습니다.
- `.env*` 파일과 실제 키는 `.gitignore`로 막혀 있으며 저장소에는 `.env.example`만 있습니다.
- 토론 내용은 서버에 저장하지 않습니다(요청 처리 중 메모리에서만 사용).
- 레이트리밋은 서버리스 인스턴스별 메모리 카운터라 인스턴스가 늘면 한도가 다소 느슨해집니다. 강한 제한이 필요하면 Vercel KV·Upstash 같은 외부 저장소로 옮기면 됩니다.
