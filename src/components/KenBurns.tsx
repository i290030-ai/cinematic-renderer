import React from "react";
import { Img, useCurrentFrame, useVideoConfig } from "remotion";
import type { KenBurnsConfig } from "../types";
import { easeInOutQuint, organicDrift } from "../utils/animations";

interface Props {
  imageUrl: string;
  totalFrames: number;
  config?: KenBurnsConfig;
  filterCSS?: string;
  /** Unique per-scene offset so each scene's organic drift feels different. */
  phaseOffset?: number;
}

/**
 * Still image with cinematic Ken Burns motion.
 *
 * Motion model:
 *  - Primary: slow pan/zoom interpolated with a quintic ease-in-out so the
 *    camera appears to gently "breathe" into position rather than mechanically
 *    sliding from A to B.
 *  - Secondary: a tiny sinusoidal drift layered on top, mimicking the
 *    imperceptible sway of a camera on a fluid head tripod.
 *
 * The image is scaled to 1.14× so movement never reveals the frame edge.
 */
export const KenBurns: React.FC<Props> = ({
  imageUrl,
  totalFrames,
  config = {},
  filterCSS = "none",
  phaseOffset = 0,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const startScale = config.startScale ?? 1.0;
  const endScale   = config.endScale   ?? 1.06;
  const startX     = config.startX     ?? 0;
  const endX       = config.endX       ?? 0;
  const startY     = config.startY     ?? 0;
  const endY       = config.endY       ?? 0;

  // Normalised time [0, 1] with quintic ease — camera glides very slowly
  const t       = Math.min(Math.max(frame / totalFrames, 0), 1);
  const easedT  = easeInOutQuint(t);

  // Primary Ken Burns values (linear between start and end, then eased)
  const scale    = startScale + (endScale - startScale) * easedT;
  const primaryX = (startX + (endX - startX) * easedT) * 5; // % of image
  const primaryY = (startY + (endY - startY) * easedT) * 5;

  // Secondary organic drift (very subtle sinusoidal wobble)
  const [driftX, driftY] = organicDrift(frame, phaseOffset);

  const totalX = primaryX + driftX;
  const totalY = primaryY + driftY;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        width,
        height,
      }}
    >
      <Img
        src={imageUrl}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          // 1.14× base scale gives buffer room for all movements
          transform: `scale(${scale * 1.14}) translate(${totalX}%, ${totalY}%)`,
          transformOrigin: "center center",
          filter: filterCSS,
          willChange: "transform",
        }}
      />
    </div>
  );
};
