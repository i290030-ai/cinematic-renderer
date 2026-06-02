import React from "react";
import { useCurrentFrame, useVideoConfig, Sequence, interpolate, spring } from "remotion";
import type { SubtitleCue } from "../types";
import { secToFrames } from "../utils/timing";
import { isRTLText, easeInOutSine } from "../utils/animations";

// Longer fade gives the words room to breathe
const FADE_IN_FRAMES  = 14;
const FADE_OUT_FRAMES = 18; // slightly slower fade-out feels more natural

interface SingleSubtitleProps {
  cue: SubtitleCue;
  color?: string;
  fps: number;
}

/**
 * A single subtitle cue with:
 *  - Gentle spring-based upward entrance
 *  - Sine-eased opacity fade-in / fade-out
 *  - Subtle scale spring (0.97 → 1.0) for organic feel
 *  - RTL-aware typography with Hebrew-optimised font stack
 */
const SingleSubtitle: React.FC<SingleSubtitleProps> = ({ cue, color = "#f0f0f0", fps }) => {
  const frame       = useCurrentFrame();
  const { width }   = useVideoConfig();
  const totalFrames = secToFrames(cue.end - cue.start, fps);

  const clamp = {
    extrapolateLeft:  "clamp" as const,
    extrapolateRight: "clamp" as const,
  };

  // Opacity — sine-eased so the fade-in and fade-out feel organic
  const rawOpacity = interpolate(
    frame,
    [0, FADE_IN_FRAMES, totalFrames - FADE_OUT_FRAMES, totalFrames],
    [0, 1, 1, 0],
    clamp
  );
  const opacity = easeInOutSine(rawOpacity);

  // Spring vertical slide — only during entrance
  const slideSpring = spring({
    frame,
    fps,
    config: { damping: 28, stiffness: 90, mass: 0.7 },
    from: 0,
    to: 1,
  });
  const translateY = interpolate(slideSpring, [0, 1], [18, 0]);

  // Subtle scale spring — letters settle into place
  const scaleSpring = spring({
    frame,
    fps,
    config: { damping: 30, stiffness: 120, mass: 0.6 },
    from: 0.97,
    to: 1.0,
  });

  const rtl      = isRTLText(cue.text);
  const fontSize = Math.round(width * 0.026);

  return (
    <div
      style={{
        position: "absolute",
        bottom: "9.5%",
        left: "50%",
        transform: `translateX(-50%) translateY(${translateY}px) scale(${scaleSpring})`,
        opacity,
        maxWidth: "76%",
        width: "76%",
        textAlign: "center",
        direction: rtl ? "rtl" : "ltr",
        pointerEvents: "none",
      }}
    >
      <span
        style={{
          fontFamily: rtl
            ? "'Noto Sans Hebrew', 'Arial Hebrew', 'David', 'Tahoma', sans-serif"
            : "'Helvetica Neue', 'Arial', 'Liberation Sans', sans-serif",
          fontSize,
          fontWeight: 400,
          color,
          lineHeight: 1.55,
          letterSpacing: rtl ? "0.01em" : "0.015em",
          textShadow: [
            "0 0 12px rgba(0,0,0,0.95)",
            "0 2px 6px rgba(0,0,0,0.85)",
            "0 0 28px rgba(0,0,0,0.70)",
            "0 4px 20px rgba(0,0,0,0.55)",
          ].join(", "),
          display: "inline-block",
          padding: "5px 16px 6px",
          background: "rgba(0,0,0,0.28)",
          borderRadius: 3,
          backdropFilter: "blur(1px)",
        }}
      >
        {cue.text}
      </span>
    </div>
  );
};

// ─── Subtitle track ───────────────────────────────────────────────────────────

interface SubtitleTrackProps {
  cues: SubtitleCue[];
  color?: string;
}

export const SubtitleTrack: React.FC<SubtitleTrackProps> = ({ cues, color }) => {
  const { fps } = useVideoConfig();

  return (
    <>
      {cues.map((cue, i) => {
        const startFrame    = secToFrames(cue.start, fps);
        const durationFrames = secToFrames(cue.end - cue.start, fps);
        return (
          <Sequence
            key={i}
            from={startFrame}
            durationInFrames={durationFrames}
            layout="none"
          >
            <SingleSubtitle cue={cue} color={color} fps={fps} />
          </Sequence>
        );
      })}
    </>
  );
};
