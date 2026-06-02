import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from "remotion";
import type { DiscussionSlide as DiscussionSlideType } from "../types";
import { isRTLText } from "../utils/animations";
import { TRANSITION_FRAMES } from "../utils/timing";

interface Props {
  slide: DiscussionSlideType;
  totalFrames: number;
}

/**
 * Final discussion slide.
 * - Elegant dark gradient background
 * - Title fades in first
 * - Each question appears with a staggered spring entrance
 * - Whole slide fades out at the end
 */
export const DiscussionSlide: React.FC<Props> = ({ slide, totalFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // Fade in / fade out
  const halfT = TRANSITION_FRAMES / 2;
  const globalOpacity = interpolate(
    frame,
    [0, halfT, totalFrames - halfT, totalFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const titleDelay = Math.round(fps * 0.3);
  const titleSpring = spring({
    frame: frame - titleDelay,
    fps,
    config: { damping: 20, stiffness: 80, mass: 1 },
    from: 0,
    to: 1,
  });

  const questions = slide.questions.map((q) =>
    typeof q === "string" ? { text: q, isRTL: undefined } : q
  );

  const ITEM_DELAY_FRAMES = Math.round(fps * 0.45);
  const TITLE_SETTLE = Math.round(fps * 0.8) + titleDelay;

  return (
    <AbsoluteFill
      style={{
        opacity: globalOpacity,
        background:
          "linear-gradient(160deg, #0a0e1a 0%, #0f1c2e 40%, #0d1520 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "6% 8%",
      }}
    >
      {/* Decorative horizontal rule */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background:
            "linear-gradient(90deg, transparent, rgba(120,160,255,0.6), transparent)",
          opacity: titleSpring,
        }}
      />

      {/* Title */}
      {slide.title && (
        <div
          style={{
            opacity: titleSpring,
            transform: `translateY(${interpolate(titleSpring, [0, 1], [-20, 0])}px)`,
            marginBottom: Math.round(height * 0.045),
            textAlign: "center",
          }}
        >
          <span
            style={{
              fontFamily: isRTLText(slide.title)
                ? "'Noto Sans Hebrew', sans-serif"
                : "'Helvetica Neue', serif",
              fontSize: Math.round(width * 0.032),
              fontWeight: 200,
              color: "rgba(200,220,255,0.95)",
              letterSpacing: isRTLText(slide.title) ? "0" : "0.18em",
              textTransform: isRTLText(slide.title) ? undefined : "uppercase",
              direction: isRTLText(slide.title) ? "rtl" : "ltr",
            }}
          >
            {slide.title}
          </span>
          <div
            style={{
              height: 1,
              background:
                "linear-gradient(90deg, transparent, rgba(120,160,255,0.5), transparent)",
              marginTop: 10,
              opacity: 0.8,
            }}
          />
        </div>
      )}

      {/* Questions */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: Math.round(height * 0.03),
          width: "100%",
          maxWidth: Math.round(width * 0.72),
        }}
      >
        {questions.map((q, i) => {
          const startFrame = TITLE_SETTLE + i * ITEM_DELAY_FRAMES;
          const qSpring = spring({
            frame: frame - startFrame,
            fps,
            config: { damping: 22, stiffness: 90, mass: 0.9 },
            from: 0,
            to: 1,
          });

          const rtl = q.isRTL ?? isRTLText(q.text);

          return (
            <div
              key={i}
              style={{
                opacity: qSpring,
                transform: `translateX(${interpolate(qSpring, [0, 1], [rtl ? 20 : -20, 0])}px)`,
                direction: rtl ? "rtl" : "ltr",
                display: "flex",
                alignItems: "flex-start",
                gap: 14,
              }}
            >
              {/* Bullet */}
              <div
                style={{
                  flexShrink: 0,
                  marginTop: Math.round(width * 0.012),
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: "rgba(120,160,255,0.8)",
                  alignSelf: "flex-start",
                  order: rtl ? 1 : 0,
                }}
              />
              <span
                style={{
                  fontFamily: rtl
                    ? "'Noto Sans Hebrew', sans-serif"
                    : "'Helvetica Neue', sans-serif",
                  fontSize: Math.round(width * 0.022),
                  fontWeight: 300,
                  color: "rgba(220,230,250,0.90)",
                  lineHeight: 1.6,
                  letterSpacing: rtl ? "0" : "0.01em",
                }}
              >
                {q.text}
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer glow */}
      <div
        style={{
          position: "absolute",
          bottom: "5.5%",
          left: 0,
          right: 0,
          textAlign: "center",
          opacity: interpolate(frame, [totalFrames * 0.6, totalFrames * 0.8], [0, 0.45], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div
          style={{
            height: 1,
            background:
              "linear-gradient(90deg, transparent, rgba(120,160,255,0.3), transparent)",
            marginBottom: 8,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
