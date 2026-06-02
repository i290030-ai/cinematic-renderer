import React from "react";
import { Composition } from "remotion";
import { CinematicFilm, calculateMetadata } from "./compositions/CinematicFilm";
import type { Storyboard } from "./types";
import sampleStoryboard from "../sample-storyboard.json";

/**
 * All Remotion compositions are registered here.
 * The `defaultProps` drives the Remotion Studio preview.
 * For production renders, inputProps override defaultProps.
 */
export const Root: React.FC = () => (
  <>
    <Composition
      id="CinematicFilm"
      component={CinematicFilm}
      calculateMetadata={calculateMetadata}
      defaultProps={{ storyboard: sampleStoryboard as unknown as Storyboard }}
      // Fallback static values (overridden by calculateMetadata at runtime)
      durationInFrames={900}
      fps={30}
      width={1920}
      height={1080}
    />
  </>
);
