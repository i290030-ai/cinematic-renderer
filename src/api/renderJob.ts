import { bundle } from "@remotion/bundler";
import { renderMedia, getCompositions } from "@remotion/renderer";
import path from "path";
import fs from "fs";
import type { Storyboard } from "../types";

// ─── Status types ─────────────────────────────────────────────────────────────

export type RenderStatus = "pending" | "rendering" | "completed" | "failed";

export interface JobStatus {
  status: RenderStatus;
  projectId: string;
  createdAt: string;
  updatedAt: string;
  progress?: number;       // 0–1, present during "rendering"
  videoUrl?: string;       // present when "completed"
  error?: string;          // present when "failed"
}

// ─── Bundle cache ─────────────────────────────────────────────────────────────
// Webpack bundle is expensive to build (~30 s). We cache it in memory so
// subsequent renders skip bundling entirely.

let bundleCache: string | null = null;
let bundlePromise: Promise<string> | null = null;

async function ensureBundle(): Promise<string> {
  if (bundleCache) return bundleCache;
  if (bundlePromise) return bundlePromise;

  console.log("[renderer] Bundling Remotion project (one-time)...");
  bundlePromise = bundle({
    entryPoint: path.resolve(process.cwd(), "src/index.tsx"),
    webpackOverride: (config) => config,
  }).then((loc) => {
    bundleCache = loc;
    bundlePromise = null;
    console.log("[renderer] Bundle ready.");
    return loc;
  });

  return bundlePromise;
}

// ─── Status helpers ───────────────────────────────────────────────────────────

function writeStatus(projectDir: string, patch: Partial<JobStatus> & { projectId: string; createdAt: string }): void {
  const statusPath = path.join(projectDir, "status.json");
  const existing: Partial<JobStatus> = fs.existsSync(statusPath)
    ? JSON.parse(fs.readFileSync(statusPath, "utf-8"))
    : {};

  const next: JobStatus = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
  } as JobStatus;

  fs.writeFileSync(statusPath, JSON.stringify(next, null, 2));
}

export function readStatus(projectDir: string): JobStatus | null {
  const statusPath = path.join(projectDir, "status.json");
  if (!fs.existsSync(statusPath)) return null;
  return JSON.parse(fs.readFileSync(statusPath, "utf-8")) as JobStatus;
}

// ─── Main render job ──────────────────────────────────────────────────────────

/**
 * Kicks off a Remotion render asynchronously.
 * Writes status.json updates at key milestones and on progress ticks.
 * The caller should fire-and-forget this (don't await at the HTTP layer).
 */
export async function startRenderJob(
  projectId: string,
  storyboard: Storyboard,
  projectDir: string,
  host: string
): Promise<void> {
  const createdAt = new Date().toISOString();
  const concurrency = parseInt(process.env.RENDER_CONCURRENCY ?? "1", 10);

  const update = (patch: Partial<JobStatus>) =>
    writeStatus(projectDir, { projectId, createdAt, ...patch });

  update({ status: "rendering", progress: 0 });
  console.log(`[renderer] Starting job ${projectId} — "${storyboard.title}"`);

  try {
    // 1. Bundle (cached after first run)
    const bundleLocation = await ensureBundle();

    // 2. Resolve composition dimensions from storyboard
    const compositions = await getCompositions(bundleLocation, {
      inputProps: { storyboard },
      timeoutInMilliseconds: 30_000,
    });

    const composition = compositions.find((c) => c.id === "CinematicFilm");
    if (!composition) {
      throw new Error('Composition "CinematicFilm" not found in bundle.');
    }

    console.log(
      `[renderer] ${projectId}: ${composition.durationInFrames} frames @ ${composition.fps}fps`
    );

    // 3. Render
    const outputPath = path.join(projectDir, "film.mp4");

    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: "h264",
      outputLocation: outputPath,
      inputProps: { storyboard },
      concurrency,
      crf: 23,   // higher = smaller file / faster encode; 18 is near-lossless
      onProgress: ({ progress }) => {
        update({ status: "rendering", progress: Math.round(progress * 100) / 100 });
      },
      timeoutInMilliseconds: 600_000, // 10 min hard limit
    });

    // 4. Success
    const videoUrl = `${host}/renders/${projectId}/film.mp4`;
    update({ status: "completed", progress: 1, videoUrl });
    console.log(`[renderer] Job ${projectId} completed → ${videoUrl}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    update({ status: "failed", error: message });
    console.error(`[renderer] Job ${projectId} failed:`, message);
    throw err;
  }
}
