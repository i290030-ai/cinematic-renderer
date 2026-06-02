import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  useVideoConfig,
  interpolate,
  useCurrentFrame,
} from "remotion";
import type { Storyboard } from "../types";
import { Scene } from "../components/Scene";
import { DiscussionSlide } from "../components/DiscussionSlide";
import { IntroTitle } from "../components/IntroTitle";
import {
  buildSceneTimings,
  totalCompositionFrames,
  secToFrames,
  TRANSITION_FRAMES,
  INTRO_FRAMES,
  ENDING_FADE_FRAMES,
} from "../utils/timing";
import { easeInOutSine } from "../utils/animations";

interface Props {
  storyboard: Storyboard;
}

/**
 * Master composition.
 *
 * Structure (absolute frame positions):
 *
 *  [0 ──────── INTRO_FRAMES]           Cinematic title sequence
 *       ↕ dissolves into
 *  [INTRO_FRAMES ──────── INTRO + scenesEnd]   Scenes with cross-fades
 *       ↕ dissolves into
 *  [discussionStart ──────── discussionEnd]    Discussion slide
 *       ↕
 *  [total - ENDING_FADE_FRAMES ──── total]     Global fade to black
 */
export const CinematicFilm: React.FC<Props> = ({ storyboard }) => {
  const { fps }  = useVideoConfig();
  const frame    = useCurrentFrame();
  const total    = totalCompositionFrames(storyboard, fps);
  const timings  = buildSceneTimings(storyboard.scenes, fps);

  // ── Background music: slow fade-in, hold, slow fade-out before end
  const bgMusicVolume = interpolate(
    frame,
    [0, INTRO_FRAMES, total - ENDING_FADE_FRAMES - 30, total - 10],
    [0, storyboard.backgroundMusicVolume ?? 0.15, storyboard.backgroundMusicVolume ?? 0.15, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // ── Discussion slide timing (within the scenes block)
  const lastTiming = timings[timings.length - 1];
  const scenesBlockEnd = lastTiming
    ? lastTiming.startFrame + lastTiming.durationFrames - TRANSITION_FRAMES
    : 0;

  const discussionDuration = storyboard.discussionSlide
    ? secToFrames(storyboard.discussionSlide.duration ?? 12, fps)
    : 0;

  // ── Global fade-to-black (overlaid on top of everything)
  const endingOpacity = interpolate(
    frame,
    [total - ENDING_FADE_FRAMES, total],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOutSine }
  );

  return (
    <AbsoluteFill style={{ background: "#000000" }}>
      {/* Global background music */}
      {storyboard.backgroundMusic && (
        <Audio
          src={storyboard.backgroundMusic}
          volume={bgMusicVolume}
          loop
        />
      )}

      {/* ── 1. Intro title sequence */}
      <Sequence from={0} durationInFrames={INTRO_FRAMES} layout="none">
        <IntroTitle storyboard={storyboard} />
      </Sequence>

      {/* ── 2. Scene sequences */}
      {timings.map(({ scene, startFrame, durationFrames }, i) => (
        <Sequence
          key={scene.id}
          from={INTRO_FRAMES + startFrame}
          durationInFrames={durationFrames}
          layout="none"
        >
          <Scene
            scene={scene}
            totalFrames={durationFrames}
            // Prime-number spaced offsets so each scene's organic drift is unique
            phaseOffset={i * 1.618 + i * 0.7}
          />
        </Sequence>
      ))}

      {/* ── 3. Discussion slide */}
      {storyboard.discussionSlide && (
        <Sequence
          from={INTRO_FRAMES + scenesBlockEnd}
          durationInFrames={discussionDuration}
          layout="none"
        >
          <DiscussionSlide
            slide={storyboard.discussionSlide}
            totalFrames={discussionDuration}
          />
        </Sequence>
      )}

      {/* ── 4. Global ending fade-to-black — overlaid above everything */}
      <AbsoluteFill
        style={{
          background: "#000000",
          opacity: endingOpacity,
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

// ─── calculateMetadata ────────────────────────────────────────────────────────

export const calculateMetadata = async ({
  props,
}: {
  props: Props;
}): Promise<{
  durationInFrames: number;
  fps: number;
  width: number;
  height: number;
}> => {
  const { storyboard } = props;
  const fps = storyboard.fps ?? 30;
  const durationInFrames = totalCompositionFrames(storyboard, fps);

  return {
    durationInFrames: Math.max(durationInFrames, 1),
    fps,
    width:  storyboard.width  ?? 1920,
    height: storyboard.height ?? 1080,
  };
};
