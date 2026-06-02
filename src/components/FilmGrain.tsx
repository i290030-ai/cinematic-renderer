import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

interface Props {
  /** Overall visibility of the grain (0–1). Default 0.045 — subtle but present. */
  opacity?: number;
}

/**
 * Animated analogue film grain using SVG feTurbulence.
 *
 * The turbulence seed advances every frame so the grain never looks static.
 * Kept at very low opacity to add texture without distracting from the image.
 */
export const FilmGrain: React.FC<Props> = ({ opacity = 0.045 }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  // Advance seed by a prime-number step so the pattern never repeats visibly
  const seed = (frame * 7) % 997;

  const filterId = `grain-${frame}`;

  return (
    <svg
      style={{
        position: "absolute",
        inset: 0,
        width,
        height,
        opacity,
        pointerEvents: "none",
        mixBlendMode: "overlay",
      }}
    >
      <defs>
        <filter id={filterId} x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.72 0.68"
            numOctaves="4"
            seed={seed}
            result="noise"
          />
          <feColorMatrix
            type="matrix"
            // Desaturate and tighten contrast — leaves only luminance variation
            values="0 0 0 0 0
                    0 0 0 0 0
                    0 0 0 0 0
                    0 0 0 18 -7"
            in="noise"
            result="grain"
          />
        </filter>
      </defs>
      <rect
        width="100%"
        height="100%"
        filter={`url(#${filterId})`}
      />
    </svg>
  );
};
