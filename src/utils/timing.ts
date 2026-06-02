import type { Scene, Storyboard } from "../types";

/** Cross-fade overlap between consecutive scenes — 1.5 s at 30 fps. */
export const TRANSITION_FRAMES = 45;

/** Cinematic intro title sequence length — 5 s. */
export const INTRO_FRAMES = 150;

/** Global ending fade-to-black duration — 2.5 s. */
export const ENDING_FADE_FRAMES = 75;

/** Seconds → frames */
export const secToFrames = (seconds: number, fps: number): number =>
  Math.round(seconds * fps);

/** Frames → seconds */
export const framesToSec = (frames: number, fps: number): number =>
  frames / fps;

export interface SceneTiming {
  scene: Scene;
  /** Absolute start frame within the scenes block (before intro offset). */
  startFrame: number;
  /** Duration of this scene in frames. */
  durationFrames: number;
  /** Index in original scenes array. */
  index: number;
}

/**
 * Build absolute timing for every scene, accounting for TRANSITION_FRAMES
 * overlap between consecutive scenes.
 */
export function buildSceneTimings(
  scenes: Scene[],
  fps: number
): SceneTiming[] {
  const timings: SceneTiming[] = [];
  let cursor = 0;

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const durationFrames = secToFrames(scene.duration, fps);

    timings.push({ scene, startFrame: cursor, durationFrames, index: i });

    // Overlap the next scene by the full transition window
    cursor += durationFrames - TRANSITION_FRAMES;
  }

  return timings;
}

/**
 * Total length of the scenes + discussion block (no intro, no ending fade).
 * The caller adds INTRO_FRAMES and ENDING_FADE_FRAMES as needed.
 */
export function totalScenesFrames(storyboard: Storyboard, fps: number): number {
  const timings = buildSceneTimings(storyboard.scenes, fps);
  if (timings.length === 0) return 0;

  const last = timings[timings.length - 1];
  let total = last.startFrame + last.durationFrames;

  if (storyboard.discussionSlide) {
    const discussionSec = storyboard.discussionSlide.duration ?? 12;
    total += secToFrames(discussionSec, fps) - TRANSITION_FRAMES;
  }

  return total;
}

/** Full composition length including intro + ending fade. */
export function totalCompositionFrames(
  storyboard: Storyboard,
  fps: number
): number {
  return INTRO_FRAMES + totalScenesFrames(storyboard, fps) + ENDING_FADE_FRAMES;
}
