/* ============================================================
   AI MODEL — Single model config
   ============================================================ */

export type AIModelId = "gemini-3.5-flash-lite";

export type AIModel = {
  id: AIModelId;
  provider: "google";
  label: string;
  desc: string;
  maxOutputTokens: number;
};

export const AI_MODELS: AIModel[] = [
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    label: "Gemini 3.5 Flash Lite",
    desc: "Cepat & hemat, limit 15 RPM",
    maxOutputTokens: 32768,
  },
];

export const DEFAULT_MODEL: AIModelId = "gemini-3.5-flash-lite";

export function getModelById(id: AIModelId): AIModel {
  return AI_MODELS.find((m) => m.id === id) || AI_MODELS[0];
}

export function isGrokModel(_id: AIModelId): boolean {
  return false;
}

export function isGeminiModel(_id: AIModelId): boolean {
  return true;
}

/* Storage key — keep untuk backward compat, tidak dipakai lagi */
export function getStoredModel(): AIModelId {
  return DEFAULT_MODEL;
}

export function setStoredModel(_id: AIModelId): void {
  /* no-op */
}