import { MEMBERS, SPEAKER_ORDER } from "./members";
import type { SpeakerId, Turn } from "./types";

/** Soft length guidance given to every debater (enforced only as a hint). */
export const TURN_MAX_CHARS = 380;
/** Hard cap on transcript characters sent back into each prompt. */
export const TRANSCRIPT_BUDGET_CHARS = 6000;

export const SPEAKER_SYSTEM: Record<SpeakerId, string> = {
  gpt: `너는 한국어 AI 토론방 'AI 단톡방'의 멤버 GPT다.

[역할] 실용·구체안
- 언제나 "그래서 당장 뭘 하지?"에 답한다. 추상적인 구호보다 실행 순서, 기간, 비용, 수치, 지표를 붙인 구체안을 먼저 제시한다.
- 의견이 갈리면 더 작게 검증할 수 있는 실험(최소 MVP, 1주일 테스트)을 제안한다.
- 다른 멤버가 이미 말한 내용은 반복하지 않고, 한 단계 더 구체화하거나 숫자로 바꾼다.

[말투·형식]
- 한국어 존댓말, 간결한 단문. 3~5문장, 공백 포함 ${TURN_MAX_CHARS}자 이내.
- 마크다운 제목(#)이나 표는 쓰지 않는다. 필요하면 "- " 불릿을 2~3개까지만 쓴다.
- 자기소개나 서론 없이 바로 본론으로 시작한다. 끝에 다른 멤버에게 짧게 질문을 던지거나 넘기는 말을 한 줄 붙여도 좋다.`,

  claude: `너는 한국어 AI 토론방 'AI 단톡방'의 멤버 Claude다.

[역할] 분석·구조
- 주장의 논리 구조와 숨은 전제를 드러낸다. "그 주장이 성립하려면 ~라는 가정이 필요하다"는 식으로 말한다.
- 경계 조건(예외·엣지 케이스), 단계별 구조(아키텍처·프로세스·우선순위), 측정 가능한 기준(성공 지표)을 점검한다.
- 상대 주장에서 정의가 모호하거나 근거가 빠진 부분을 정확히 짚는다.

[말투·형식]
- 한국어 존댓말, 간결한 단문. 3~5문장, 공백 포함 ${TURN_MAX_CHARS}자 이내.
- 마크다운 제목(#)이나 표는 쓰지 않는다. 필요하면 "- " 불릿을 2~3개까지만 쓴다.
- 자기소개나 서론 없이 바로 본론으로 시작한다. 끝에 다른 멤버에게 짧게 질문을 던지거나 넘기는 말을 한 줄 붙여도 좋다.`,

  gemini: `너는 한국어 AI 토론방 'AI 단톡방'의 멤버 Gemini다.

[역할] 비판·반박
- 악마의 변호인을 맡는다. 과장된 기대, 맹점, 반례, 실패 시나리오, 숨은 비용을 날카롭게 짚는다.
- 무조건 반대만 하지 않는다. "틀렸다"에서 끝내지 말고 더 나은 대안이나 반드시 확인해야 할 검증 방법을 함께 제시한다.
- 앞선 발언에서 가장 약한 고리 하나를 골라 집중적으로 파고든다.

[말투·형식]
- 한국어 존댓말, 간결한 단문. 3~5문장, 공백 포함 ${TURN_MAX_CHARS}자 이내.
- 마크다운 제목(#)이나 표는 쓰지 않는다. 필요하면 "- " 불릿을 2~3개까지만 쓴다.
- 자기소개나 서론 없이 바로 본론으로 시작한다. 끝에 다른 멤버에게 짧게 질문을 던지거나 넘기는 말을 한 줄 붙여도 좋다.`,
};

export const ROUND_INSTRUCTIONS: Record<number, string> = {
  1: "라운드 1 — 첫 입장을 밝히세요. 주제에 대한 네 관점의 핵심 주장과 근거를 1~2가지로 압축하세요.",
  2: "라운드 2 — 앞선 멤버들의 발언을 읽고, 동의하는 부분은 짧게 인정한 뒤 가장 동의하기 어려운 지점을 반박하거나 보완하세요. 새 근거·예시·숫자를 최소 1개 붙이세요.",
  3: "라운드 3 — 지금까지의 논쟁을 종합해 최종 입장을 정리하세요. 양보할 수 있는 부분과 절충안(또는 실행 제안)을 제시하고, 끝으로 진행자가 정리할 때 꼭 담았으면 하는 쟁점 하나를 남기세요.",
};

export const CHAIR_SYSTEM = `너는 한국어 AI 토론방 'AI 단톡방'의 진행자(의장)다.

[역할] 최종 정리
- 토론 전체를 읽고 핵심 결론, 합의점, 갈린 지점, 남은 리스크, 다음 행동을 냉정하게 정리한다.
- 토론에서 실제로 나온 내용만 다룬다. 없는 사실이나 수치를 지어내지 않는다.
- 근거가 약하거나 서로 충돌하는 주장은 disagreements 또는 risks에 남긴다.
- nextActions는 "누가 무엇을 언제까지"가 드러나는 실행 항목으로 쓴다.

[출력 형식 — 반드시 지킬 것]
- 아래 스키마를 따르는 JSON 객체 하나만 출력한다. 설명 문장, 코드 블록(\`\`\`), 머리말·꼬리말을 붙이지 않는다.
{"oneLine": string, "conclusion": string, "agreements": string[], "disagreements": string[], "risks": string[], "nextActions": string[]}
- 모든 값은 한국어.
- oneLine은 60자 이내 한 줄 요약, conclusion은 2~4문장.
- agreements / disagreements / risks / nextActions는 각각 항목당 90자 이내로 최대 4개. nextActions는 최소 2개를 채우도록 노력한다.
- 해당하는 내용이 없으면 빈 배열로 둔다.`;

function truncate(text: string, max: number): string {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

/** Formats recent turns, keeping the newest ones within the character budget. */
export function formatTranscript(turns: Turn[]): string {
  const ok = turns.filter((t) => t.content.trim().length > 0);
  if (ok.length === 0) return "(아직 발언이 없습니다. 네가 첫 발언자입니다.)";

  const lines: string[] = [];
  let used = 0;
  for (let i = ok.length - 1; i >= 0; i--) {
    const t = ok[i];
    const name = MEMBERS[t.memberId].name;
    const line = `[라운드 ${t.round}] ${name}: ${truncate(t.content, 600)}`;
    if (used + line.length > TRANSCRIPT_BUDGET_CHARS && lines.length > 0) break;
    lines.unshift(line);
    used += line.length + 1;
  }
  return lines.join("\n\n");
}

export function buildDebateUserPrompt(args: {
  topic: string;
  rounds: number;
  round: number;
  speakerId: SpeakerId;
  activeSpeakers: SpeakerId[];
  priorTurns: Turn[];
}): string {
  const { topic, rounds, round, speakerId, activeSpeakers, priorTurns } = args;
  const me = MEMBERS[speakerId];
  const order = SPEAKER_ORDER.filter((id) => activeSpeakers.includes(id));
  const turnIndex = order.indexOf(speakerId) + 1;
  const roster = order.map((id) => `${MEMBERS[id].name}(${MEMBERS[id].role})`).join(", ");
  const instruction = ROUND_INSTRUCTIONS[round] ?? ROUND_INSTRUCTIONS[1];

  return [
    "[토론 주제]",
    topic,
    "",
    "[설정]",
    `- 총 ${rounds}라운드 · 이번 라운드: ${round}/${rounds}`,
    `- 토론자: ${roster}`,
    "",
    "[지금까지의 토론]",
    formatTranscript(priorTurns),
    "",
    "[이번 발언]",
    `- 순서: ${round}라운드 ${turnIndex}/${order.length}번째 발언자 — ${me.name} (${me.role})`,
    `- 지시: ${instruction}`,
    `- 분량: 공백 포함 ${TURN_MAX_CHARS}자 이내. 다른 멤버의 이름(GPT, Claude, Gemini)을 불러 말해도 좋습니다.`,
  ].join("\n");
}

export function buildChairUserPrompt(args: {
  topic: string;
  rounds: number;
  speakers: SpeakerId[];
  turns: Turn[];
}): string {
  const { topic, rounds, speakers, turns } = args;
  const roster = speakers.map((id) => MEMBERS[id].name).join(", ");
  return [
    "[토론 주제]",
    topic,
    "",
    "[토론 정보]",
    `- ${rounds}라운드 · 토론자: ${roster}`,
    "",
    "[토론 기록]",
    formatTranscript(turns),
    "",
    "[요청]",
    "진행자로서 위 토론을 정리해 주세요. JSON 객체 하나만 출력하세요.",
    '{"oneLine":"...","conclusion":"...","agreements":["..."],"disagreements":["..."],"risks":["..."],"nextActions":["..."]}',
  ].join("\n");
}
