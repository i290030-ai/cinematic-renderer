import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { isRTLText } from "../utils/animations";

interface Props {
  title: string;
  /** Colour for text (default white). */
  color?: string;
}

/**
 * Brief scene title that appears at the top of the frame for the first 3 seconds,
 * fades in with a spring and fades out smoothly.
 */
export const SceneTitle: React.FC<Props> = ({ title, color = "#ffffff" }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  const holdFrames = Math.round(fps * 2.8);
  const fadeOutStart = holdFrames;
  const fadeOutEnd = holdFrames + Math.round(fps * 0.6);

  const entrance = spring({
    frame,
    fps,
    config: { damping: 22, stiffness: 100, mass: 0.9 },
    from: 0,
    to: 1,
  });

  const exitOpacity = interpolate(
    frame,
    [fadeOutStart, fadeOutEnd],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const opacity = Math.min(entrance, exitOpacity);
  const translateY = interpolate(entrance, [0, 1], [-10, 0]);
  const rtl = isRTLText(title);

  return (
    <div
      style={{
        position: "absolute",
        top: "9%",
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        opacity,
        transform: `translateY(${translateY}px)`,
        pointerEvents: "none",
        direction: rtl ? "rtl" : "ltr",
      }}
    >
      <span
        style={{
          fontFamily: rtl
            ? "'Noto Sans Hebrew', 'Arial Hebrew', sans-serif"
            : "'Helvetica Neue', 'Georgia', serif",
          fontSize: Math.round(width * 0.022),
          fontWeight: 300,
          color,
          letterSpacing: "0.15em",
          textTransform: rtl ? undefined : "uppercase",
          textShadow: "0 1px 8px rgba(0,0,0,0.8)",
          borderBottom: "1px solid rgba(255,255,255,0.35)",
          paddingBottom: 6,
        }}
      >
        {title}
      </span>
    </div>
  );
};
