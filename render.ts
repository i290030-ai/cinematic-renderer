/**
 * render.ts — CLI render script for Reflective Animation Studio
 *
 * Usage:
 *   npx ts-node -P tsconfig.node.json render.ts <storyboard.json> [output.mp4] [--concurrency=N]
 *
 * Examples:
 *   npx ts-node -P tsconfig.node.json render.ts sample-storyboard.json output/film.mp4
 *   npx ts-node -P tsconfig.node.json render.ts my-lesson.json output/lesson.mp4 --concurrency=4
 */

import path from "path";
import fs from "fs";
import { bundle } from "@remotion/bundler";
import { renderMedia, getCompositions } from "@remotion/renderer";
import type { Storyboard } from "./src/types";

// ─── Parse CLI args ───────────────────────────────────────────────────────────

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const flags = Object.fromEntries(
  process.argv
    .slice(2)
    .filter((a) => a.startsWith("--"))
    .map((a) => {
      const [key, val] = a.replace("--", "").split("=");
      return [key, val ?? "true"];
    })
);

const storyboardPath = args[0];
const outputPath = args[1] ?? "output/film.mp4";
const concurrency = parseInt(flags["concurrency"] ?? "2", 10);

if (!storyboardPath) {
  console.error("Usage: ts-node render.ts <storyboard.json> [output.mp4]");
  process.exit(1);
}

// ─── Load storyboard ──────────────────────────────────────────────────────────

const resolvedStoryboard = path.resolve(process.cwd(), storyboardPath);
if (!fs.existsSync(resolvedStoryboard)) {
  console.error(`Storyboard file not found: ${resolvedStoryboard}`);
  process.exit(1);
}

const storyboard: Storyboard = JSON.parse(
  fs.readFileSync(resolvedStoryboard, "utf-8")
);

console.log(`\nReflective Animation Studio — Cinematic Renderer`);
console.log(`------------------------------------------------`);
console.log(`Title      : ${storyboard.title}`);
console.log(`Scenes     : ${storyboard.scenes.length}`);
console.log(`FPS        : ${storyboard.fps ?? 30}`);
console.log(`Resolution : ${storyboard.width ?? 1920}x${storyboard.height ?? 1080}`);
console.log(`Output     : ${outputPath}`);
console.log(`Concurrency: ${concurrency}`);
console.log(`------------------------------------------------\n`);

// ─── Ensure output directory ──────────────────────────────────────────────────

const outDir = path.dirname(path.resolve(process.cwd(), outputPath));
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

// ─── Render ───────────────────────────────────────────────────────────────────

(async () => {
  console.log("Bundling Remotion project...");

  const bundleLocation = await bundle({
    entryPoint: path.join(__dirname, "src/index.tsx"),
    // Forward webpack overrides if needed
    webpackOverride: (config) => config,
  });

  console.log("Resolving composition...");

  const compositions = await getCompositions(bundleLocation, {
    inputProps: { storyboard },
    timeoutInMilliseconds: 30_000,
  });

  const composition = compositions.find((c) => c.id === "CinematicFilm");
  if (!composition) {
    throw new Error('Composition "CinematicFilm" not found in bundle.');
  }

  console.log(
    `Rendering ${composition.durationInFrames} frames at ${composition.fps}fps...`
  );

  const startTime = Date.now();

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: "h264",
    outputLocation: path.resolve(process.cwd(), outputPath),
    inputProps: { storyboard },
    concurrency,
    // High-quality H.264 settings
    crf: 18,
    videoBitrate: undefined,
    // Progress reporting
    onProgress: ({ progress, renderedFrames, encodedFrames }) => {
      const pct = Math.round(progress * 100);
      process.stdout.write(
        `\r  Progress: ${pct}%  rendered=${renderedFrames}  encoded=${encodedFrames}  `
      );
    },
    timeoutInMilliseconds: 120_000,
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n\nDone. Render took ${elapsed}s.`);
  console.log(`Output saved: ${path.resolve(process.cwd(), outputPath)}\n`);
})().catch((err) => {
  console.error("\nRender failed:", err);
  process.exit(1);
});
