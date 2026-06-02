import { interpolate, spring } from "remotion";
import type { EmotionalTone } from "../types";

// ─── Easing functions ─────────────────────────────────────────────────────────

/** Smooth S-curve — slows at both ends. Best for camera drifts. */
export const easeInOutSine = (t: number): number =>
  -(Math.cos(Math.PI * t) - 1) / 2;

/** Cubic ease-in-out — slightly sharper S. Good for reveals. */
export const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Ease-out expo — fast start, gentle landing. Good for entrances. */
export const easeOutExpo = (t: number): number =>
  t === 1 ? 1 : 1 - Math.pow(2, -10 * t);

/** Ease-in-out quintic — very gentle start and end. Cinematic pans. */
export const easeInOutQuint = (t: number): number =>
  t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;

// ─── Core animation helpers ───────────────────────────────────────────────────

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

/** Clamp-interpolate shorthand. */
export const lerp = (
  frame: number,
  from: number,
  to: number,
  valueFrom: number,
  valueTo: number
): number => interpolate(frame, [from, to], [valueFrom, valueTo], clamp);

/**
 * Scene-level opacity: gentle fade-in then fade-out with a soft S-curve.
 * Produces a filmic dissolve rather than a mechanical cross-fade.
 */
export function sceneOpacity(
  localFrame: number,
  totalFrames: number,
  halfTransition: number
): number {
  // Linear ramps
  const rawIn  = lerp(localFrame, 0, halfTransition, 0, 1);
  const rawOut = lerp(localFrame, totalFrames - halfTransition, totalFrames, 1, 0);
  const raw    = Math.min(rawIn, rawOut);
  // Apply sine ease for the softest possible dissolve
  return easeInOutSine(raw);
}

/** Spring-based entrance for UI elements. */
export function springEntrance(frame: number, fps: number, delay = 0): number {
  return spring({
    frame: frame - delay,
    fps,
    config: { damping: 24, stiffness: 100, mass: 0.8 },
    from: 0,
    to: 1,
  });
}

// ─── Organic camera drift ─────────────────────────────────────────────────────

/**
 * Returns a [dx, dy] pair in percentage units that adds an imperceptible
 * sinusoidal secondary motion — like a camera breathing on a tripod.
 * Amplitude is intentionally tiny (~0.3–0.4 % of image size).
 *
 * Each scene should pass a unique `phaseOffset` so drifts feel different.
 */
export function organicDrift(
  frame: number,
  phaseOffset = 0
): [number, number] {
  const dx = Math.sin(frame * 0.0055 + phaseOffset)       * 0.35;
  const dy = Math.cos(frame * 0.0038 + phaseOffset + 1.1) * 0.28;
  return [dx, dy];
}

// ─── Emotional tone colour palette ───────────────────────────────────────────

export interface ToneStyle {
  overlay: string;
  vignette: string;
  filterCSS: string;
  subtitleColor: string;
  /** Slight hue shift applied during this tone (for future use). */
  hue: number;
}

const TONES: Record<EmotionalTone, ToneStyle> = {
  reflective: {
    overlay:       "rgba(15, 32, 72, 0.20)",
    vignette:      "rgba(6, 14, 38, 0.78)",
    filterCSS:     "saturate(0.78) brightness(0.94) contrast(1.06)",
    subtitleColor: "#dceeff",
    hue: 220,
  },
  hopeful: {
    overlay:       "rgba(190, 148, 40, 0.13)",
    vignette:      "rgba(50, 24, 6, 0.62)",
    filterCSS:     "saturate(1.08) brightness(1.03) contrast(1.01)",
    subtitleColor: "#fff8e2",
    hue: 38,
  },
  melancholic: {
    overlay:       "rgba(22, 22, 52, 0.26)",
    vignette:      "rgba(0, 0, 22, 0.84)",
    filterCSS:     "saturate(0.45) brightness(0.88) contrast(1.10)",
    subtitleColor: "#c8d2df",
    hue: 210,
  },
  energetic: {
    overlay:       "rgba(160, 36, 16, 0.11)",
    vignette:      "rgba(70, 16, 0, 0.58)",
    filterCSS:     "saturate(1.22) brightness(1.05) contrast(1.09)",
    subtitleColor: "#fff0e6",
    hue: 18,
  },
  contemplative: {
    overlay:       "rgba(24, 42, 32, 0.20)",
    vignette:      "rgba(8, 20, 14, 0.74)",
    filterCSS:     "saturate(0.68) brightness(0.92) contrast(1.07)",
    subtitleColor: "#d8ecda",
    hue: 140,
  },
  inspirational: {
    overlay:       "rgba(130, 180, 240, 0.11)",
    vignette:      "rgba(16, 34, 70, 0.62)",
    filterCSS:     "saturate(1.04) brightness(1.06) contrast(1.02)",
    subtitleColor: "#eef6ff",
    hue: 210,
  },
  neutral: {
    overlay:       "rgba(0, 0, 0, 0.10)",
    vignette:      "rgba(0, 0, 0, 0.62)",
    filterCSS:     "saturate(0.92) brightness(0.98) contrast(1.02)",
    subtitleColor: "#f0f0f0",
    hue: 0,
  },
};

export const getToneStyle = (tone?: EmotionalTone): ToneStyle =>
  TONES[tone ?? "neutral"];

// ─── RTL detection ────────────────────────────────────────────────────────────

const HEBREW_RE = /[\u0590-\u05FF\uFB1D-\uFB4F]/;
const ARABIC_RE = /[\u0600-\u06FF]/;

export const isRTLText = (text: string): boolean =>
  HEBREW_RE.test(text) || ARABIC_RE.test(text);
