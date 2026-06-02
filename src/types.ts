// ─── Subtitle ────────────────────────────────────────────────────────────────

export interface SubtitleCue {
  /** Display text. Hebrew / RTL text is auto-detected. */
  text: string;
  /** Start time in seconds, relative to scene start. */
  start: number;
  /** End time in seconds, relative to scene start. */
  end: number;
}

// ─── Ken Burns ───────────────────────────────────────────────────────────────

export interface KenBurnsConfig {
  /** Scale at the beginning of the scene (default 1.0). */
  startScale?: number;
  /** Scale at the end of the scene (default 1.08). */
  endScale?: number;
  /** X offset at start, fraction of container width −1 to 1 (default 0). */
  startX?: number;
  /** X offset at end, fraction of container width −1 to 1 (default 0). */
  endX?: number;
  /** Y offset at start, fraction of container height −1 to 1 (default 0). */
  startY?: number;
  /** Y offset at end, fraction of container height −1 to 1 (default 0). */
  endY?: number;
}

// ─── Emotional tone ───────────────────────────────────────────────────────────

export type EmotionalTone =
  | "reflective"
  | "hopeful"
  | "melancholic"
  | "energetic"
  | "contemplative"
  | "inspirational"
  | "neutral";

// ─── Transition ──────────────────────────────────────────────────────────────

export type TransitionType = "fade" | "dissolve" | "wipe-left" | "wipe-right";

// ─── Scene ───────────────────────────────────────────────────────────────────

export interface Scene {
  id: string;
  /** URL or local path to a still image. */
  imageUrl: string;
  /** URL or local path to a narration audio file (mp3/wav/ogg). */
  narrationAudio?: string;
  /** Volume for this scene's narration (0–1, default 1). */
  narrationVolume?: number;
  subtitles?: SubtitleCue[];
  /** Scene duration in seconds. */
  duration: number;
  emotionalTone?: EmotionalTone;
  /** Transition FROM this scene to the next (default "dissolve"). */
  transition?: TransitionType;
  kenBurns?: KenBurnsConfig;
  /** Optional scene title shown briefly at the start. */
  title?: string;
}

// ─── Discussion slide ─────────────────────────────────────────────────────────

export interface DiscussionQuestion {
  text: string;
  /** Force RTL rendering. Auto-detected for Hebrew if omitted. */
  isRTL?: boolean;
}

export interface DiscussionSlide {
  title?: string;
  questions: (string | DiscussionQuestion)[];
  /** Slide duration in seconds (default 12). */
  duration?: number;
}

// ─── Storyboard ──────────────────────────────────────────────────────────────

export interface Storyboard {
  /** Film title shown on the opening frame (if any). */
  title: string;
  /** Frames per second (default 30). */
  fps?: number;
  /** Output width in px (default 1920). */
  width?: number;
  /** Output height in px (default 1080). */
  height?: number;
  scenes: Scene[];
  discussionSlide?: DiscussionSlide;
  /** Optional background music track played at low volume across the whole film. */
  backgroundMusic?: string;
  /** Background music volume 0–1 (default 0.15). */
  backgroundMusicVolume?: number;
}
