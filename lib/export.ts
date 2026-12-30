import { MEMBERS } from "./members";
import type { RoundtableSuccess, SpeakerId } from "./types";

function bullets(items: string[], checkboxes = false): string {
  if (items.length === 0) return "- (없음)";
  return items.map((item) => (checkboxes ? `- [ ] ${item}` : `- ${item}`)).join("\n");
}

function formatDate(): string {
  try {
    return new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/**
 * Markdown the user can paste straight into Pickle (or any chat):
 * conclusion + open risks + next actions, with a short debate digest when there is no chair.
 */
export function buildSummaryMarkdown(result: RoundtableSuccess): string {
  const lines: string[] = [];
  const speakerNames = result.speakers.map((id) => MEMBERS[id].name).join(" · ");
  const modeLabel = result.isDemoMode
    ? "데모 모드(내장 예시)"
    : result.mode === "free"
      ? "무료 모델(:free)"
      : "유료 모델";
  const s = result.summary;

  lines.push(`# 🤖 AI 단톡방 결론 — ${result.topic}`, "");

  if (s) {
    if (s.oneLine) lines.push(`**한 줄 요약:** ${s.oneLine}`, "");
    if (s.conclusion) lines.push("## ✅ 핵심 결론", s.conclusion, "");
    else if (s.raw) lines.push("## ✅ 핵심 결론 (진행자 원문)", s.raw, "");
    if (s.agreements.length > 0) lines.push("## 🤝 합의된 점", bullets(s.agreements), "");
    if (s.disagreements.length > 0) lines.push("## ⚔️ 갈린 지점 · 남은 쟁점", bullets(s.disagreements), "");
    if (s.risks.length > 0) lines.push("## ⚠️ 남은 리스크", bullets(s.risks), "");
    if (s.nextActions.length > 0) lines.push("## 🚀 다음 행동", bullets(s.nextActions, true), "");
  } else {
    lines.push("## 💬 토론 발언 정리 (진행자 없음)", "");
    const lastBySpeaker = new Map<SpeakerId, string>();
    for (const t of result.turns) {
      if (!t.error && t.content.trim()) lastBySpeaker.set(t.memberId, t.content.trim());
    }
    for (const id of result.speakers) {
      const text = lastBySpeaker.get(id);
      if (text) {
        lines.push(`### ${MEMBERS[id].name} (${MEMBERS[id].role})`, text, "");
      }
    }
  }

  lines.push("---");
  lines.push(
    `토론: ${speakerNames}${result.includeChair ? " · 진행자" : ""} · ${result.rounds}라운드 · ${modeLabel} · ${formatDate()}`,
  );
  return lines.join("\n");
}

/** Copies text with a fallback for browsers/webviews without the async clipboard API. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
