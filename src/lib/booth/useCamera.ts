"use client";

import { useEffect, useState } from "react";

function describe(err: unknown): string {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError")
    return "Camera access was blocked. Allow the camera in your browser's site settings, then reload.";
  if (name === "NotFoundError") return "No camera was found on this device.";
  if (name === "NotReadableError")
    return "Your camera is being used by another app. Close it and try again.";
  return "Couldn't start the camera.";
}

/** Opens the front camera while `active`, and the mic too when `withAudio`. */
export function useCamera(active: boolean, withAudio: boolean) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: withAudio
          ? { echoCancellation: true, noiseSuppression: true }
          : false,
      })
      .then((ms) => {
        if (cancelled) {
          for (const t of ms.getTracks()) t.stop();
          return;
        }
        opened = ms;
        setStream(ms);
      })
      .catch((err) => {
        if (!cancelled) setError(describe(err));
      });
    return () => {
      cancelled = true;
      if (opened) for (const t of opened.getTracks()) t.stop();
      setStream(null);
    };
  }, [active, withAudio]);

  return { stream, error };
}
