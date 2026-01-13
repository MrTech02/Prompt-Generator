export interface PromptParams {
  aspect_ratio: string;
  steps: number;
  cfg: number;
  sampler: string;
}

export interface PromptVariant {
  name: string;
  prompt: string;
}

export interface GenerateResponse {
  prompt: string;
  negative_prompt: string;
  style_tags: string[];
  params: PromptParams;
  variants: PromptVariant[];
  used_fallback: boolean;
}

export interface HistoryItem extends GenerateResponse {
  id: string;
  timestamp: number;
  sourceType: 'upload' | 'url';
  sourceValue: string; // Filename or URL
}

export type PresetType = "SDXL" | "Stable Diffusion 1.5" | "Midjourney-style" | "Gemini-style";
