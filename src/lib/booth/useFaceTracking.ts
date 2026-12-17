"use client";

import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { type RefObject, useEffect, useRef, useState } from "react";
import type { FacePose } from "./faceTracking";

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";
const XNNPACK_INFO = "Created TensorFlow Lite XNNPACK delegate for CPU.";

let landmarkerPromise: Promise<FaceLandmarker> | null = null;
let lastTimestamp = 0;

async function initializeLandmarker() {
  // MediaPipe's WASM runtime captures its logger while the package initializes.
  // Filter its one known INFO line at that point; filtering around each frame is
  // too late because the runtime may already hold a reference to console.error.
  const originalError = console.error;
  console.error = (...args: Parameters<typeof console.error>) => {
    if (
      args.some((arg) => typeof arg === "string" && arg.includes(XNNPACK_INFO))
    ) {
      return;
    }
    originalError.apply(console, args);
  };

  try {
    const { FaceLandmarker, FilesetResolver } = await import(
      "@mediapipe/tasks-vision"
    );
    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    return await FaceLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_URL },
      runningMode: "VIDEO",
      numFaces: 1,
    });
  } finally {
    console.error = originalError;
  }
}

function getLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = initializeLandmarker().catch((error) => {
      landmarkerPromise = null;
      throw error;
    });
  }
  return landmarkerPromise;
}

function detectFrame(
  landmarker: FaceLandmarker,
  video: HTMLVideoElement,
  timestamp: number,
) {
  return landmarker.detectForVideo(video, timestamp);
}

function poseFromEyes(
  landmarks: { x: number; y: number }[],
  videoWidth: number,
  videoHeight: number,
): FacePose | null {
  const left = landmarks[33];
  const right = landmarks[263];
  const faceLeft = landmarks[234];
  const faceRight = landmarks[454];
  const forehead = landmarks[10];
  const chin = landmarks[152];
  if (!left || !right || !faceLeft || !faceRight || !forehead || !chin)
    return null;
  const eyeDeltaX = (right.x - left.x) * videoWidth;
  const eyeDeltaY = (right.y - left.y) * videoHeight;
  const width = Math.hypot(eyeDeltaX, eyeDeltaY) / videoWidth;
  if (width < 0.02) return null;
  return {
    x: (left.x + right.x) / 2,
    y: (left.y + right.y) / 2,
    width,
    faceWidth: Math.abs(faceRight.x - faceLeft.x),
    faceHeight: Math.abs(chin.y - forehead.y),
    angle: Math.atan2(eyeDeltaY, eyeDeltaX),
  };
}

function smooth(previous: FacePose | null, next: FacePose): FacePose {
  if (!previous) return next;
  // Ease out tiny landmark jitter while allowing quick movement to catch up.
  const movement =
    Math.hypot(next.x - previous.x, next.y - previous.y) +
    Math.abs(next.width - previous.width) * 0.5 +
    Math.abs(next.angle - previous.angle) * 0.04;
  const k = Math.min(0.72, Math.max(0.2, 0.2 + movement * 3.2));
  const angleDelta = Math.atan2(
    Math.sin(next.angle - previous.angle),
    Math.cos(next.angle - previous.angle),
  );
  return {
    x: previous.x + (next.x - previous.x) * k,
    y: previous.y + (next.y - previous.y) * k,
    width: previous.width + (next.width - previous.width) * k,
    faceWidth: previous.faceWidth + (next.faceWidth - previous.faceWidth) * k,
    faceHeight:
      previous.faceHeight + (next.faceHeight - previous.faceHeight) * k,
    angle: previous.angle + angleDelta * k,
  };
}

export function useFaceTracking(
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean,
) {
  const [pose, setPose] = useState<FacePose | null>(null);
  const poseRef = useRef<FacePose | null>(null);

  useEffect(() => {
    if (!active) {
      poseRef.current = null;
      setPose(null);
      return;
    }
    let cancelled = false;
    let frame = 0;
    let lastVideoTime = -1;
    let lastInference = 0;
    let lastFaceAt = 0;

    void getLandmarker()
      .then((landmarker) => {
        const loop = () => {
          if (cancelled) return;
          frame = requestAnimationFrame(loop);
          const video = videoRef.current;
          const now = performance.now();
          if (
            !video ||
            video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
            video.currentTime === lastVideoTime ||
            now - lastInference < 75
          ) {
            return;
          }
          lastVideoTime = video.currentTime;
          lastInference = now;
          lastTimestamp = Math.max(now, lastTimestamp + 1);
          try {
            const result = detectFrame(landmarker, video, lastTimestamp);
            const next = poseFromEyes(
              result.faceLandmarks[0] ?? [],
              video.videoWidth,
              video.videoHeight,
            );
            if (next) {
              lastFaceAt = now;
              const filtered = smooth(poseRef.current, next);
              poseRef.current = filtered;
              setPose(filtered);
            } else if (now - lastFaceAt > 300 && poseRef.current) {
              poseRef.current = null;
              setPose(null);
            }
          } catch {
            // Keep the camera usable if an individual frame cannot be read.
          }
        };
        loop();
      })
      .catch(() => {
        // Camera capture still works if the model or WASM files cannot load.
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      poseRef.current = null;
    };
  }, [active, videoRef]);

  return { pose, poseRef };
}
