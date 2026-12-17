"use client";

import { useEffect, useState } from "react";

/**
 * A stand-in video for a device whose camera is missing, blocked or busy, so
 * it can still join a room: the friend sees a "Camera off" card instead of
 * waiting forever, and this device still receives the friend's video.
 */
export function usePlaceholderStream(active: boolean) {
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    if (!ctx || typeof canvas.captureStream !== "function") return;

    let tick = 0;
    const draw = () => {
      tick += 1;
      const g = ctx.createLinearGradient(0, 0, 640, 480);
      g.addColorStop(0, "#1c1424");
      g.addColorStop(1, "#2a1420");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 640, 480);
      // The video is shown mirrored, so draw the text mirrored to read right.
      ctx.save();
      ctx.translate(640, 0);
      ctx.scale(-1, 1);
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "600 34px system-ui, sans-serif";
      ctx.fillText("Camera off", 320, 236);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.font = "18px system-ui, sans-serif";
      ctx.fillText("No camera on this device", 320, 276);
      ctx.restore();
      // A 1px change each frame keeps browsers sending frames.
      ctx.fillStyle = tick % 2 ? "#1c1424" : "#1c1425";
      ctx.fillRect(0, 0, 1, 1);
    };
    draw();
    const timer = setInterval(draw, 500);
    const ms = canvas.captureStream(4);
    setStream(ms);

    return () => {
      clearInterval(timer);
      for (const t of ms.getTracks()) t.stop();
      setStream(null);
    };
  }, [active]);

  return stream;
}
