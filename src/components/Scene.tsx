import React from "react";
import { AbsoluteFill, Audio, useCurrentFrame } from "remotion";
import type { Scene as SceneType } from "../types";
import { KenBurns } from "./KenBurns";
import { AmbientLayer } from "./AmbientLayer";
import { SubtitleTrack } from "./Subtitle";
import { SceneTitle } from "./SceneTitle";
import { FilmGrain } from "./FilmGrain";
import { getToneStyle, sceneOpacity } from "../utils/animations";
import { TRANSITION_FRAMES } from "../utils/timing";

interface Props {
  scene: SceneType;
  totalFrames: number;
  /**
   * Deterministic per-scene offset for the organic drift, so consecutive
   * scenes feel visually distinct even if their Ken Burns config is similar.
   */
  phaseOffset?: number;
}

/**
 * One cinematic scene — layered stack (back to front):
 *  1. Ken Burns image     — pan/zoom + organic drift
 *  2. Ambient layer       — colour grading, vignette, letterbox
 *  3. Film grain          — analogue texture
 *  4. Narration audio
 *  5. Scene title card    — brief, fades after ~3 s
 *  6. Subtitle track      — timed cues with spring entrance
 *
 * The entire scene fades in/out with a sine-eased opacity curve to produce
 * the softest possible cross-dissolve.
 */
export const Scene: React.FC<Props> = ({ scene, totalFrames, phaseOffset = 0 }) => {
  const frame     = useCurrentFrame();
  const halfT     = TRANSITION_FRAMES / 2;
  const opacity   = sceneOpacity(frame, totalFrames, halfT);
  const toneStyle = getToneStyle(scene.emotionalTone);

  return (
    <AbsoluteFill style={{ opacity }}>
      {/* 1. Image with Ken Burns */}
      <KenBurns
        imageUrl={scene.imageUrl}
        totalFrames={totalFrames}
        config={scene.kenBurns}
        filterCSS={toneStyle.filterCSS}
        phaseOffset={phaseOffset}
      />

      {/* 2. Cinematic atmosphere */}
      <AmbientLayer tone={scene.emotionalTone} />

      {/* 3. Film grain */}
      <FilmGrain opacity={0.042} />

      {/* 4. Narration audio */}
      {scene.narrationAudio && (
        <Audio
          src={scene.narrationAudio}
          volume={scene.narrationVolume ?? 1}
        />
      )}

      {/* 5. Scene title card */}
      {scene.title && (
        <SceneTitle title={scene.title} color={toneStyle.subtitleColor} />
      )}

      {/* 6. Subtitles */}
      {scene.subtitles && scene.subtitles.length > 0 && (
        <SubtitleTrack cues={scene.subtitles} color={toneStyle.subtitleColor} />
      )}
    </AbsoluteFill>
  );
};
