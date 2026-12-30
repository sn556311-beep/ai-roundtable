import { LIMITS, MEMBER_ORDER, SPEAKER_ORDER } from "./members";
import type { MemberId, ModelMode, SpeakerId } from "./types";

export interface RoundtableInput {
  topic: string;
  speakers: SpeakerId[];
  includeChair: boolean;
  rounds: number;
  mode: ModelMode;
}

export type ParseResult = { ok: true; value: RoundtableInput } | { ok: false; message: string };

const VALID_MEMBERS = new Set<string>(MEMBER_ORDER);

export function cleanTopic(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseRoundtableRequest(body: unknown): ParseResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, message: "요청 본문이 올바르지 않아요." };
  }
  const b = body as Record<string, unknown>;

  if (typeof b.topic !== "string") {
    return { ok: false, message: "topic(토론 주제)을 문자열로 보내 주세요." };
  }
  const topic = cleanTopic(b.topic);
  if (topic.length < LIMITS.minTopicChars) {
    return { ok: false, message: `토론 주제를 ${LIMITS.minTopicChars}자 이상 입력해 주세요.` };
  }
  if (topic.length > LIMITS.maxTopicChars) {
    return { ok: false, message: `토론 주제는 ${LIMITS.maxTopicChars}자 이내로 입력해 주세요.` };
  }

  let members: MemberId[];
  if (b.members === undefined) {
    members = [...MEMBER_ORDER];
  } else {
    if (!Array.isArray(b.members)) {
      return { ok: false, message: "members는 멤버 ID 배열이어야 해요." };
    }
    const picked = new Set<MemberId>();
    for (const m of b.members) {
      if (typeof m !== "string" || !VALID_MEMBERS.has(m)) {
        return { ok: false, message: "알 수 없는 멤버가 포함되어 있어요." };
      }
      picked.add(m as MemberId);
    }
    members = MEMBER_ORDER.filter((id) => picked.has(id));
  }

  // Convenience alias: includeChair can add or remove the chair explicitly.
  if (typeof b.includeChair === "boolean") {
    const set = new Set<MemberId>(members);
    if (b.includeChair) set.add("chair");
    else set.delete("chair");
    members = MEMBER_ORDER.filter((id) => set.has(id));
  }

  if (members.length < LIMITS.minMembers) {
    return { ok: false, message: `멤버를 ${LIMITS.minMembers}명 이상 선택해 주세요.` };
  }

  const speakers = SPEAKER_ORDER.filter((id) => members.includes(id));
  if (speakers.length === 0) {
    return { ok: false, message: "토론자(GPT·Claude·Gemini)를 최소 1명 선택해 주세요." };
  }

  let rounds = 2;
  if (b.rounds !== undefined) {
    if (
      typeof b.rounds !== "number" ||
      !Number.isInteger(b.rounds) ||
      b.rounds < 1 ||
      b.rounds > LIMITS.maxRounds
    ) {
      return { ok: false, message: `라운드는 1~${LIMITS.maxRounds} 사이의 정수여야 해요.` };
    }
    rounds = b.rounds;
  }

  let mode: ModelMode = "paid";
  if (b.mode !== undefined) {
    if (b.mode !== "paid" && b.mode !== "free") {
      return { ok: false, message: 'mode는 "paid" 또는 "free"여야 해요.' };
    }
    mode = b.mode;
  }

  return {
    ok: true,
    value: {
      topic,
      speakers,
      includeChair: members.includes("chair"),
      rounds,
      mode,
    },
  };
}
