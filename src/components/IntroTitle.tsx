import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";
import type { Storyboard } from "../types";
import { isRTLText, easeInOutSine } from "../utils/animations";
import { INTRO_FRAMES } from "../utils/timing";

interface Props {
  storyboard: Storyboard;
}

/**
 * Cinematic opening title sequence — 5 s (INTRO_FRAMES = 150 @ 30fps).
 *
 * Timeline:
 *  0–18   : pure black (opening breath)
 *  18–70  : title spring-entrance with letter-spacing expansion
 *  55–100 : decorative line draws in left-to-right
 *  80–120 : subtitle / tagline fades up
 *  120–135: everything breathes
 *  135–150: fade to black (dissolves into first scene)
 */
export const IntroTitle: React.FC<Props> = ({ storyboard }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // ── Global fade-out so the intro dissolves into scene 1
  const globalOpacity = interpolate(
    frame,
    [0, 14, INTRO_FRAMES - 18, INTRO_FRAMES],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // ── Title entrance
  const titleStart  = 18;
  const titleSpring = spring({
    frame: frame - titleStart,
    fps,
    config: { damping: 26, stiffness: 70, mass: 1.1 },
    from: 0,
    to: 1,
  });

  // Letter-spacing animation: starts wide, settles to normal
  const rtl = isRTLText(storyboard.title);
  const letterSpacingNum = interpolate(
    titleSpring,
    [0, 1],
    rtl ? [0.04, 0.02] : [0.50, 0.22],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const letterSpacing = `${letterSpacingNum.toFixed(3)}em`;

  // ── Decorative horizontal rule draws in
  const lineStart = 55;
  const lineWidth = interpolate(
    frame,
    [lineStart, lineStart + 40],
    [0, Math.round(width * 0.22)],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutSine,
    }
  );

  // ── Subtitle / tagline
  const taglineStart = 80;
  const taglineSpring = spring({
    frame: frame - taglineStart,
    fps,
    config: { damping: 28, stiffness: 80, mass: 0.9 },
    from: 0,
    to: 1,
  });

  return (
    <AbsoluteFill
      style={{
        background: "#000000",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity: globalOpacity,
      }}
    >
      {/* Subtle vignette gives depth to the black */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 50%, rgba(12,12,20,0) 35%, rgba(0,0,0,0.8) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Main title */}
      <div
        style={{
          opacity: titleSpring,
          transform: `translateY(${interpolate(titleSpring, [0, 1], [-22, 0])}px)`,
          textAlign: "center",
          direction: rtl ? "rtl" : "ltr",
          marginBottom: Math.round(height * 0.022),
        }}
      >
        <span
          style={{
            fontFamily: rtl
              ? "'Noto Sans Hebrew', 'Arial Hebrew', sans-serif"
              : "'Helvetica Neue', 'Georgia', 'Times New Roman', serif",
            fontSize: Math.round(width * 0.038),
            fontWeight: 200,
            color: "rgba(240,240,248,0.96)",
            letterSpacing,
            textTransform: rtl ? undefined : "uppercase",
            display: "inline-block",
          }}
        >
          {storyboard.title}
        </span>
      </div>

      {/* Decorative line — centred, draws in */}
      <div
        style={{
          width: lineWidth,
          height: 1,
          background:
            "linear-gradient(90deg, transparent, rgba(180,200,255,0.55), transparent)",
          marginBottom: Math.round(height * 0.028),
          transition: "none",
        }}
      />

      {/* Tagline / year — optional secondary information */}
      <div
        style={{
          opacity: taglineSpring,
          transform: `translateY(${interpolate(taglineSpring, [0, 1], [10, 0])}px)`,
          textAlign: "center",
        }}
      >
        <span
          style={{
            fontFamily: rtl
              ? "'Noto Sans Hebrew', sans-serif"
              : "'Helvetica Neue', sans-serif",
            fontSize: Math.round(width * 0.014),
            fontWeight: 300,
            color: "rgba(160,176,210,0.72)",
            letterSpacing: rtl ? "0.05em" : "0.28em",
            textTransform: rtl ? undefined : "uppercase",
            direction: rtl ? "rtl" : "ltr",
          }}
        >
          {/* Reflective Animation Studio identifier */}
          {rtl ? "סטודיו לאנימציה רפלקטיבית" : "Reflective Animation Studio"}
        </span>
      </div>
    </AbsoluteFill>
  );
};
