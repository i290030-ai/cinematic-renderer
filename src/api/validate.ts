import type { Storyboard } from "../types";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const VALID_TONES = new Set([
  "reflective", "hopeful", "melancholic", "energetic",
  "contemplative", "inspirational", "neutral",
]);

const VALID_TRANSITIONS = new Set([
  "fade", "dissolve", "wipe-left", "wipe-right",
]);

const DEFAULT_DISCUSSION_SLIDE = {
  title: "שאלות לדיון",
  duration: 12,
  questions: [
    "מה הרעיון המרכזי של הסרטון?",
    "איזו סצנה עוררה בכם מחשבה?",
    "איזו שאלה הייתם רוצים להעלות לדיון?",
  ],
};

/**
 * Normalizes a storyboard in-place before validation/rendering.
 * Fixes known edge cases from Base44 payloads rather than rejecting them.
 */
export function normalizeStoryboard(sb: Partial<Storyboard>): void {
  // ── scenes
  if (Array.isArray(sb.scenes)) {
    sb.scenes.forEach((scene, i) => {
      // Auto-assign id if missing
      if (!scene.id) {
        (scene as unknown as Record<string, unknown>).id = `scene-${i + 1}`;
      }

      // Default duration to 5 s if missing or invalid
      if (typeof scene.duration !== "number" || scene.duration <= 0) {
        scene.duration = 5;
      } else if (scene.duration > 120) {
        scene.duration = 120;
      }

      // Fix unknown emotionalTone
      if (scene.emotionalTone !== undefined && !VALID_TONES.has(scene.emotionalTone)) {
        scene.emotionalTone = "reflective";
      }

      // Fix unknown transition
      if (scene.transition !== undefined && !VALID_TRANSITIONS.has(scene.transition)) {
        scene.transition = "dissolve";
      }

      // Drop malformed subtitles silently
      if (scene.subtitles !== undefined && !Array.isArray(scene.subtitles)) {
        delete (scene as unknown as Record<string, unknown>).subtitles;
      }
    });
  }

  // ── discussionSlide: create default if absent or questions empty
  const ds = sb.discussionSlide;
  if (
    !ds ||
    !Array.isArray(ds.questions) ||
    ds.questions.length === 0
  ) {
    sb.discussionSlide = { ...DEFAULT_DISCUSSION_SLIDE };
  }
}

/**
 * Hard validation — only rejects what cannot be recovered:
 *   • missing title
 *   • missing / empty scenes
 *   • any scene missing imageUrl
 */
export function validateStoryboard(data: unknown): ValidationResult {
  const errors: string[] = [];

  if (typeof data !== "object" || data === null) {
    return { valid: false, errors: ["Storyboard must be a JSON object"] };
  }

  const sb = data as Record<string, unknown>;

  if (!sb.title || typeof sb.title !== "string" || sb.title.trim() === "") {
    errors.push("title: required non-empty string");
  }

  if (!Array.isArray(sb.scenes) || sb.scenes.length === 0) {
    errors.push("scenes: required non-empty array");
  } else {
    (sb.scenes as unknown[]).forEach((scene, i) => {
      const s = scene as Record<string, unknown>;
      if (!s.imageUrl || typeof s.imageUrl !== "string") {
        errors.push(`scenes[${i}].imageUrl: required string`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}
