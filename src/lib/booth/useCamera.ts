"use client";

import { useEffect, useState } from "react";

function describe(err: unknown): string {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError")
    return "Camera access was blocked. Allow the camera in your browser's site settings, then tap Try again.";
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return "No camera was found. If this device has one, switch it on (many laptops use a key like Fn+F6) and allow it in Windows Settings → Privacy → Camera, then tap Try again.";
  if (name === "NotReadableError" || name === "AbortError")
    return "Your camera is being used by another app or browser tab. Close it, then tap Try again.";
  return "Couldn't start the camera. Tap Try again.";
}

const VIDEO: MediaTrackConstraints = {
  facingMode: "user",
  width: { ideal: 1280 },
  height: { ideal: 960 },
};
const AUDIO: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
};

/**
 * Opens the front camera while `active`, and the mic too when `withAudio`.
 * Falls back step by step, so a missing or blocked microphone (or a camera
 * that dislikes the preferred size) doesn't stop the camera from opening.
 */
export function useCamera(active: boolean, withAudio: boolean) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` re-runs it on Try again
  useEffect(() => {
    if (!active) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "This browser can't open the camera here. Use https:// or localhost, in a recent browser.",
      );
      return;
    }
    let cancelled = false;
    let opened: MediaStream | null = null;
    setError(null);

    const tries: MediaStreamConstraints[] = [
      ...(withAudio ? [{ video: VIDEO, audio: AUDIO }] : []),
      { video: VIDEO, audio: false },
      { video: true, audio: false },
    ];

    (async () => {
      let firstError: unknown = null;
      for (const constraints of tries) {
        try {
          const ms = await navigator.mediaDevices.getUserMedia(constraints);
          if (cancelled) {
            for (const t of ms.getTracks()) t.stop();
            return;
          }
          opened = ms;
          setStream(ms);
          return;
        } catch (err) {
          firstError ??= err;
          // A blocked camera won't change by asking differently (a blocked
          // mic will: the next try asks for the camera alone).
          if (
            !constraints.audio &&
            err instanceof DOMException &&
            err.name === "NotAllowedError"
          )
            break;
        }
      }
      if (!cancelled) setError(describe(firstError));
    })();

    return () => {
      cancelled = true;
      if (opened) for (const t of opened.getTracks()) t.stop();
      setStream(null);
    };
  }, [active, withAudio, attempt]);

  const retry = () => setAttempt((a) => a + 1);

  return { stream, error, retry };
}
