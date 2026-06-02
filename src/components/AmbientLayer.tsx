import React from "react";
import { useVideoConfig } from "remotion";
import type { EmotionalTone } from "../types";
import { getToneStyle } from "../utils/animations";

interface Props {
  tone?: EmotionalTone;
  opacity?: number;
}

/**
 * Cinematic atmosphere layer — stacked above the image, below subtitles.
 *
 * Layers (back to front):
 *  1. Tonal colour overlay  — per-emotion colour tint
 *  2. Deep radial vignette  — pulls eye to centre
 *  3. Top gradient shadow   — grounds scene titles
 *  4. Bottom gradient shadow — grounds subtitles
 *  5. Cinematic letterbox   — 2.39:1 crop feel
 *  6. Subtle inner glow     — adds depth along top/bottom bars
 */
export const AmbientLayer: React.FC<Props> = ({ tone, opacity = 1 }) => {
  const { width, height } = useVideoConfig();
  const style = getToneStyle(tone);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        width,
        height,
        pointerEvents: "none",
        opacity,
      }}
    >
      {/* 1. Colour tint */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: style.overlay,
          mixBlendMode: "multiply",
        }}
      />

      {/* 2. Deep vignette — multi-stop for more organic fall-off */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `
            radial-gradient(
              ellipse 90% 85% at 50% 50%,
              transparent 30%,
              ${style.vignette.replace(")", ", 0.3)").replace("rgba", "rgba")} 62%,
              ${style.vignette} 100%
            )
          `,
        }}
      />

      {/* 3. Top shadow — title breathing room */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "22%",
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.18) 60%, transparent 100%)",
        }}
      />

      {/* 4. Bottom shadow — subtitle breathing room */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "32%",
          background:
            "linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.22) 55%, transparent 100%)",
        }}
      />

      {/* 5. Letterbox bars — true 2.39:1 cinematic crop */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "5.25%",
          background: "#000000",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "5.25%",
          background: "#000000",
        }}
      />

      {/* 6. Inner edge glow — mimics lens diffusion along letterbox borders */}
      <div
        style={{
          position: "absolute",
          top: "5.25%",
          left: 0,
          right: 0,
          height: 2,
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.04) 30%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.04) 70%, transparent 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "5.25%",
          left: 0,
          right: 0,
          height: 2,
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.04) 30%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.04) 70%, transparent 100%)",
        }}
      />
    </div>
  );
};
