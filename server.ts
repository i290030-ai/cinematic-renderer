/**
 * Cinematic Renderer API
 *
 * POST /render            Submit a storyboard; returns { projectId, status: "pending" }
 * GET  /render/:id/status Poll job status; returns JobStatus object
 * GET  /renders/:id/film.mp4  Static MP4 download (served automatically)
 * GET  /health            Liveness check
 *
 * Authentication: x-api-key header (or ?apiKey= query param)
 * Start: npm run server
 */

import express, { Request, Response, NextFunction } from "express";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import crypto from "crypto";

import { validateStoryboard, normalizeStoryboard } from "./src/api/validate";
import { startRenderJob, readStatus } from "./src/api/renderJob";
import type { Storyboard } from "./src/types";

dotenv.config();

// ─── Config ───────────────────────────────────────────────────────────────────

const PORT        = parseInt(process.env.PORT ?? "3001", 10);
// RENDER_EXTERNAL_URL is set automatically by Render.com; fall back to HOST or localhost.
const HOST        = (
  process.env.RENDER_EXTERNAL_URL ??
  process.env.HOST ??
  `http://localhost:${PORT}`
).replace(/\/$/, "");
const API_KEY     = process.env.RENDER_API_KEY ?? "";
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? "*";
const RENDERS_DIR = path.resolve(process.cwd(), "renders");

// ─── Pilot-mode limits ────────────────────────────────────────────────────────
const PILOT_MAX_SCENES = 15;
const PILOT_FPS        = 24;
const PILOT_WIDTH      = 1280;
const PILOT_HEIGHT     = 720;

// ─── Bootstrap ────────────────────────────────────────────────────────────────

if (!fs.existsSync(RENDERS_DIR)) {
  fs.mkdirSync(RENDERS_DIR, { recursive: true });
}

// ─── App ──────────────────────────────────────────────────────────────────────

const app = express();

app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(req.method, req.url, req.headers.origin);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-api-key, ngrok-skip-browser-warning");
  res.setHeader("Access-Control-Max-Age", "86400");
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  next();
});

app.use(express.json({ limit: "10mb" }));

// Serve rendered MP4 files at /renders/<projectId>/film.mp4
app.use("/renders", express.static(RENDERS_DIR));

// ─── Middleware: API key ──────────────────────────────────────────────────────

function requireApiKey(req: Request, res: Response, next: NextFunction): void {
  if (!API_KEY) {
    // No key configured — open access (dev mode)
    next();
    return;
  }

  const provided =
    (req.headers["x-api-key"] as string | undefined) ??
    (req.query["apiKey"] as string | undefined);

  if (!provided || provided !== API_KEY) {
    res.status(401).json({ error: "Unauthorized: missing or invalid x-api-key" });
    return;
  }

  next();
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Prevent path-traversal in projectId. */
function sanitizeId(raw: string): string | null {
  const clean = raw.replace(/[^a-zA-Z0-9\-_]/g, "");
  return clean.length > 0 && clean.length <= 128 ? clean : null;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * POST /render
 *
 * Body (JSON):
 * {
 *   projectId?:            string  (auto-generated if omitted)
 *   title:                 string
 *   fps?:                  number  (default 30)
 *   width?:                number  (default 1920)
 *   height?:               number  (default 1080)
 *   scenes:                Scene[]
 *   discussionSlide?:      DiscussionSlide
 *   backgroundMusic?:      string
 *   backgroundMusicVolume?: number
 * }
 *
 * Response (202):
 * { status: "pending", projectId, message }
 */
app.post("/render", requireApiKey, async (req: Request, res: Response): Promise<void> => {
  const {
    projectId: rawId,
    title,
    scenes: rawScenes,
    discussionSlide,
    backgroundMusic,
    backgroundMusicVolume,
  } = req.body ?? {};

  // ── Pilot-mode enforcement ────────────────────────────────────────────────
  if (Array.isArray(rawScenes) && rawScenes.length > PILOT_MAX_SCENES) {
    res.status(400).json({
      error: `Pilot mode limits storyboards to ${PILOT_MAX_SCENES} scenes (got ${rawScenes.length}).`,
    });
    return;
  }

  // Hard-cap resolution and fps to pilot limits regardless of what was sent.
  const fps    = PILOT_FPS;
  const width  = PILOT_WIDTH;
  const height = PILOT_HEIGHT;
  const scenes = rawScenes;

  // Build storyboard object
  const storyboard: Partial<Storyboard> = {
    title,
    scenes,
    fps,
    width,
    height,
    ...(discussionSlide       !== undefined && { discussionSlide }),
    ...(backgroundMusic       !== undefined && { backgroundMusic }),
    ...(backgroundMusicVolume !== undefined && { backgroundMusicVolume }),
  };

  // Normalize (fix tolerably-bad fields before validation)
  normalizeStoryboard(storyboard);
  console.log("[server] normalized storyboard:", JSON.stringify(storyboard, null, 2));

  // Validate (hard rules only)
  const validation = validateStoryboard(storyboard);
  if (!validation.valid) {
    res.status(400).json({ error: "Invalid storyboard", details: validation.errors });
    return;
  }

  // Resolve project ID
  const projectId = sanitizeId(rawId ?? crypto.randomUUID());
  if (!projectId) {
    res.status(400).json({ error: "Invalid projectId: use alphanumeric characters, hyphens, underscores only" });
    return;
  }

  // Guard: don't overwrite a running render
  const projectDir = path.join(RENDERS_DIR, projectId);
  if (fs.existsSync(projectDir)) {
    const existing = readStatus(projectDir);
    if (existing?.status === "rendering") {
      res.status(409).json({
        error: "A render for this projectId is already in progress",
        projectId,
        status: "rendering",
      });
      return;
    }
  }

  // Create project directory and persist storyboard
  fs.mkdirSync(projectDir, { recursive: true });
  fs.writeFileSync(
    path.join(projectDir, "storyboard.json"),
    JSON.stringify(storyboard, null, 2)
  );

  // Seed initial status
  fs.writeFileSync(
    path.join(projectDir, "status.json"),
    JSON.stringify({
      status: "pending",
      projectId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }, null, 2)
  );

  console.log(`[server] Rendering storyboard with ${(storyboard.scenes ?? []).length} scenes`);

  // Fire-and-forget render (does NOT block the response)
  startRenderJob(projectId, storyboard as Storyboard, projectDir, HOST).catch((err) => {
    console.error(`[server] Unhandled render error for ${projectId}:`, err);
  });

  res.status(202).json({
    status: "pending",
    projectId,
    message: `Render started. Poll GET /render/${projectId}/status for updates.`,
    warning: "Free-tier rendering may be slow. The service can sleep between requests — first render after inactivity may take 1–2 minutes to start.",
    pilotLimits: { fps: PILOT_FPS, width: PILOT_WIDTH, height: PILOT_HEIGHT, maxScenes: PILOT_MAX_SCENES },
  });
});

/**
 * GET /render/:projectId/status
 *
 * Response:
 * {
 *   status:    "pending" | "rendering" | "completed" | "failed"
 *   projectId: string
 *   createdAt: ISO string
 *   updatedAt: ISO string
 *   progress?: number   (0–1, during "rendering")
 *   videoUrl?: string   (when "completed")
 *   error?:    string   (when "failed")
 * }
 */
app.get("/render/:projectId/status", requireApiKey, (req: Request, res: Response): void => {
  const projectId = sanitizeId(req.params.projectId);
  if (!projectId) {
    res.status(400).json({ error: "Invalid projectId" });
    return;
  }

  const projectDir = path.join(RENDERS_DIR, projectId);
  const status = readStatus(projectDir);

  if (!status) {
    res.status(404).json({ error: "Project not found", projectId });
    return;
  }

  res.json(status);
});

/**
 * GET /health
 * Simple liveness probe.
 */
app.get("/health", (_req: Request, res: Response): void => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── Global error handler ─────────────────────────────────────────────────────

app.use((err: Error, _req: Request, res: Response, _next: NextFunction): void => {
  console.error("[server] Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

// ─── Start ────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log("\nCinematic Renderer API");
  console.log("─────────────────────────────────────");
  console.log(`  Listening : http://localhost:${PORT}`);
  console.log(`  Public URL: ${HOST}`);
  console.log(`  API key   : ${API_KEY ? "enabled" : "DISABLED (set RENDER_API_KEY)"}`);
  console.log(`  CORS      : ${CORS_ORIGIN}`);
  console.log(`  Renders   : ${RENDERS_DIR}`);
  console.log("─────────────────────────────────────\n");
});
