import type { MemberId, ModelMode } from "./types";

export const MEMBER_IDS: MemberId[] = ["gpt", "claude", "gemini", "chair"];

export const SPEAKER_IDS: MemberId[] = ["gpt", "claude", "gemini"];

/**
 * Default OpenRouter model ids.
 *
 * Verified against https://openrouter.ai/api/v1/models on 2026-12-30.
 * The plan's example ids `anthropic/claude-3.5-haiku` and
 * `google/gemini-2.0-flash-001` are no longer listed in the OpenRouter catalog,
 * so the defaults below use their current cheap/fast equivalents instead.
 * Every role can be overridden with the env vars in MODEL_ENV_KEYS.
 */
const MODEL_DEFAULTS: Record<ModelMode, Record<MemberId, string>> = {
  paid: {
    gpt: "openai/gpt-6-luna",
    claude: "anthropic/claude-haiku-5.5",
    gemini: "google/gemini-3.5-flash-lite",
    chair: "anthropic/claude-haiku-5.5",
  },
  free: {
    gpt: "z-ai/glm-5.3:free",
    claude: "nvidia/nemotron-3-ultra-550b-a55b:free",
    gemini: "google/gemma-4-31b-it:free",
    chair: "prime-intellect/intellect-4:free",
  },
};

/** Env var names that override each role's model. */
export const MODEL_ENV_KEYS: Record<ModelMode, Record<MemberId, string>> = {
  paid: {
    gpt: "MODEL_GPT",
    claude: "MODEL_CLAUDE",
    gemini: "MODEL_GEMINI",
    chair: "MODEL_CHAIR",
  },
  free: {
    gpt: "MODEL_GPT_FREE",
    claude: "MODEL_CLAUDE_FREE",
    gemini: "MODEL_GEMINI_FREE",
    chair: "MODEL_CHAIR_FREE",
  },
};

export function getModels(mode: ModelMode): Record<MemberId, string> {
  const resolved = {} as Record<MemberId, string>;
  for (const id of MEMBER_IDS) {
    const override = process.env[MODEL_ENV_KEYS[mode][id]]?.trim();
    resolved[id] = override || MODEL_DEFAULTS[mode][id];
  }
  return resolved;
}

export function getAllModels(): Record<ModelMode, Record<MemberId, string>> {
  return { paid: getModels("paid"), free: getModels("free") };
}
