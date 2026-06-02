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

/**
 * Validates an incoming storyboard payload.
 * Returns a list of human-readable errors (empty = valid).
 */
export function validateStoryboard(data: unknown): ValidationResult {
  const errors: string[] = [];

  if (typeof data !== "object" || data === null) {
    return { valid: false, errors: ["Storyboard must be a JSON object"] };
  }

  const sb = data as Record<string, unknown>;

  // ── title
  if (!sb.title || typeof sb.title !== "string" || sb.title.trim() === "") {
    errors.push("title: required non-empty string");
  }

  // ── fps / dimensions
  if (sb.fps !== undefined) {
    if (typeof sb.fps !== "number" || sb.fps < 1 || sb.fps > 60) {
      errors.push("fps: must be a number between 1 and 60");
    }
  }
  if (sb.width !== undefined && (typeof sb.width !== "number" || sb.width < 100)) {
    errors.push("width: must be a number >= 100");
  }
  if (sb.height !== undefined && (typeof sb.height !== "number" || sb.height < 100)) {
    errors.push("height: must be a number >= 100");
  }

  // ── scenes
  if (!Array.isArray(sb.scenes) || sb.scenes.length === 0) {
    errors.push("scenes: required non-empty array");
  } else {
    (sb.scenes as unknown[]).forEach((scene, i) => {
      const prefix = `scenes[${i}]`;

      if (typeof scene !== "object" || scene === null) {
        errors.push(`${prefix}: must be an object`);
        return;
      }

      const s = scene as Record<string, unknown>;

      if (!s.id || typeof s.id !== "string") {
        errors.push(`${prefix}.id: required string`);
      }

      if (!s.imageUrl || typeof s.imageUrl !== "string") {
        errors.push(`${prefix}.imageUrl: required string`);
      }

      if (typeof s.duration !== "number" || s.duration <= 0) {
        errors.push(`${prefix}.duration: must be a positive number (seconds)`);
      } else if (s.duration > 120) {
        errors.push(`${prefix}.duration: must be <= 120 seconds`);
      }

      if (s.emotionalTone !== undefined && !VALID_TONES.has(s.emotionalTone as string)) {
        errors.push(`${prefix}.emotionalTone: must be one of ${[...VALID_TONES].join(", ")}`);
      }

      if (s.transition !== undefined && !VALID_TRANSITIONS.has(s.transition as string)) {
        errors.push(`${prefix}.transition: must be one of ${[...VALID_TRANSITIONS].join(", ")}`);
      }

      if (s.subtitles !== undefined) {
        if (!Array.isArray(s.subtitles)) {
          errors.push(`${prefix}.subtitles: must be an array`);
        } else {
          (s.subtitles as unknown[]).forEach((cue, j) => {
            const cp = `${prefix}.subtitles[${j}]`;
            if (typeof cue !== "object" || cue === null) {
              errors.push(`${cp}: must be an object`);
              return;
            }
            const c = cue as Record<string, unknown>;
            if (typeof c.text !== "string" || c.text.trim() === "") {
              errors.push(`${cp}.text: required non-empty string`);
            }
            if (typeof c.start !== "number" || c.start < 0) {
              errors.push(`${cp}.start: must be a non-negative number`);
            }
            if (typeof c.end !== "number" || (c.end as number) <= (c.start as number)) {
              errors.push(`${cp}.end: must be greater than start`);
            }
          });
        }
      }
    });
  }

  // ── discussionSlide
  if (sb.discussionSlide !== undefined) {
    if (typeof sb.discussionSlide !== "object" || sb.discussionSlide === null) {
      errors.push("discussionSlide: must be an object");
    } else {
      const ds = sb.discussionSlide as Record<string, unknown>;
      if (!Array.isArray(ds.questions) || ds.questions.length === 0) {
        errors.push("discussionSlide.questions: required non-empty array");
      }
      if (ds.duration !== undefined && (typeof ds.duration !== "number" || ds.duration <= 0)) {
        errors.push("discussionSlide.duration: must be a positive number");
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
