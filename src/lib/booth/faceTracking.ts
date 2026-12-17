import type { FaceEffectId } from "./options";

export type FacePose = {
  x: number;
  y: number;
  width: number;
  faceWidth: number;
  faceHeight: number;
  angle: number;
};

type Box = { x: number; y: number; w: number; h: number };

function mapFace(
  pose: FacePose,
  sourceWidth: number,
  sourceHeight: number,
  box: Box,
) {
  if (!sourceWidth || !sourceHeight || !box.w || !box.h) return null;
  const scale = Math.max(box.w / sourceWidth, box.h / sourceHeight);
  const renderedWidth = sourceWidth * scale;
  const renderedHeight = sourceHeight * scale;
  const cropX = (renderedWidth - box.w) / 2;
  const cropY = (renderedHeight - box.h) / 2;
  const eyeWidth = pose.width * sourceWidth * scale;
  return {
    x: (1 - pose.x) * sourceWidth * scale - cropX,
    y: pose.y * sourceHeight * scale - cropY,
    eyeWidth,
    faceWidth: pose.faceWidth * sourceWidth * scale,
    faceHeight: pose.faceHeight * sourceHeight * scale,
    angle: -pose.angle,
  };
}

function drawGlasses(ctx: CanvasRenderingContext2D, dark = false) {
  ctx.lineWidth = 7;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = dark ? "rgba(22, 18, 33, 0.9)" : "rgba(182, 219, 255, 0.3)";
  ctx.strokeStyle = dark ? "#100e18" : "#251b31";
  for (const x of [-52, 52]) {
    ctx.beginPath();
    ctx.roundRect(x - 44, -27, 88, 56, 17);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-9, -3);
  ctx.quadraticCurveTo(0, -13, 9, -3);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-96, -4);
  ctx.lineTo(-108, 2);
  ctx.moveTo(96, -4);
  ctx.lineTo(108, 2);
  ctx.stroke();

  ctx.strokeStyle = dark
    ? "rgba(255,255,255,0.72)"
    : "rgba(255,255,255,0.68)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-78, -14);
  ctx.lineTo(-62, -14);
  ctx.moveTo(26, -14);
  ctx.lineTo(42, -14);
  ctx.stroke();
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.86);
  ctx.bezierCurveTo(x - s * 0.12, y + s * 0.72, x - s * 0.5, y + s * 0.45, x - s * 0.5, y + s * 0.25);
  ctx.bezierCurveTo(x - s * 0.5, y - s * 0.05, x - s * 0.12, y - s * 0.12, x, y + s * 0.13);
  ctx.bezierCurveTo(x + s * 0.12, y - s * 0.12, x + s * 0.5, y - s * 0.05, x + s * 0.5, y + s * 0.25);
  ctx.bezierCurveTo(x + s * 0.5, y + s * 0.45, x + s * 0.12, y + s * 0.72, x, y + s * 0.86);
  ctx.closePath();
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? r * 0.46 : r;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawCat(ctx: CanvasRenderingContext2D, eyeWidth: number, faceWidth: number) {
  const earY = -eyeWidth * 0.82;
  const earX = faceWidth * 0.31;
  ctx.fillStyle = "#252035";
  ctx.strokeStyle = "#171321";
  ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * earX - eyeWidth * 0.19, earY + eyeWidth * 0.42);
    ctx.quadraticCurveTo(
      side * earX - eyeWidth * 0.12,
      earY - eyeWidth * 0.5,
      side * earX + eyeWidth * 0.22,
      earY + eyeWidth * 0.36,
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f48fb1";
    ctx.beginPath();
    ctx.moveTo(side * earX - eyeWidth * 0.08, earY + eyeWidth * 0.2);
    ctx.lineTo(side * earX + eyeWidth * 0.02, earY - eyeWidth * 0.14);
    ctx.lineTo(side * earX + eyeWidth * 0.12, earY + eyeWidth * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#252035";
  }

  const whiskerY = eyeWidth * 0.48;
  ctx.strokeStyle = "#f7eaf2";
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    for (let row = -1; row <= 1; row++) {
      ctx.beginPath();
      ctx.moveTo(side * eyeWidth * 0.2, whiskerY + row * 8);
      ctx.lineTo(side * (faceWidth * 0.54), whiskerY + row * 15);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#ef82a6";
  ctx.beginPath();
  ctx.moveTo(0, whiskerY - 4);
  ctx.lineTo(-8, whiskerY + 5);
  ctx.lineTo(8, whiskerY + 5);
  ctx.closePath();
  ctx.fill();
}

function drawBunny(ctx: CanvasRenderingContext2D, eyeWidth: number) {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * eyeWidth * 0.32, -eyeWidth * 1.05);
    ctx.rotate(side * -0.15);
    ctx.fillStyle = "#fff5fa";
    ctx.strokeStyle = "#d98aaf";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -eyeWidth * 0.28, eyeWidth * 0.18, eyeWidth * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f2a9c8";
    ctx.beginPath();
    ctx.ellipse(0, -eyeWidth * 0.28, eyeWidth * 0.085, eyeWidth * 0.39, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#f4a0c1";
  ctx.beginPath();
  ctx.arc(0, -eyeWidth * 0.58, eyeWidth * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

function drawClown(ctx: CanvasRenderingContext2D, eyeWidth: number, faceWidth: number) {
  ctx.fillStyle = "#f23950";
  ctx.strokeStyle = "#a91632";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, eyeWidth * 0.52, eyeWidth * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.arc(-eyeWidth * 0.05, eyeWidth * 0.46, eyeWidth * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,90,125,0.68)";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * faceWidth * 0.35, eyeWidth * 0.55, eyeWidth * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMustache(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(0, 82);
  ctx.fillStyle = "#30202a";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-20, -13, -44, -30, -64, -19);
  ctx.bezierCurveTo(-83, -9, -77, 13, -59, 14);
  ctx.bezierCurveTo(-38, 14, -24, 4, 0, 0);
  ctx.bezierCurveTo(24, 4, 38, 14, 59, 14);
  ctx.bezierCurveTo(77, 13, 83, -9, 64, -19);
  ctx.bezierCurveTo(44, -30, 20, -13, 0, 0);
  ctx.fill();
  ctx.restore();
}

function drawFreckles(ctx: CanvasRenderingContext2D, faceWidth: number) {
  ctx.fillStyle = "rgba(105, 49, 45, 0.82)";
  const spots: [number, number, number][] = [
    [0.2, 0.3, 0.023],
    [0.31, 0.35, 0.018],
    [0.4, 0.29, 0.02],
    [0.26, 0.43, 0.016],
    [0.43, 0.42, 0.014],
  ];
  for (const side of [-1, 1]) {
    for (const [x, y, radius] of spots) {
      ctx.beginPath();
      ctx.arc(
        side * faceWidth * x,
        52 + faceWidth * y,
        faceWidth * radius,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
}

/** Draw one face effect in the same mirrored crop as the camera. */
export function drawFaceEffect(
  ctx: CanvasRenderingContext2D,
  effect: FaceEffectId,
  pose: FacePose | null,
  sourceWidth: number,
  sourceHeight: number,
  box: Box,
) {
  if (!pose || effect === "none") return;
  const mapped = mapFace(pose, sourceWidth, sourceHeight, box);
  if (!mapped) return;

  ctx.save();
  ctx.translate(box.x + mapped.x, box.y + mapped.y);
  ctx.rotate(mapped.angle);
  const scale = mapped.eyeWidth / 104;

  if (effect === "glasses" || effect === "sunglasses") {
    ctx.scale(scale, scale);
    drawGlasses(ctx, effect === "sunglasses");
  } else if (effect === "hearts") {
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(255, 105, 170, 0.25)";
    ctx.strokeStyle = "#e9408e";
    ctx.lineWidth = 6;
    for (const x of [-52, 52]) {
      drawHeart(ctx, x, -30, 64);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-9, -8);
    ctx.quadraticCurveTo(0, -17, 9, -8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-88, -8);
    ctx.lineTo(-105, -2);
    ctx.moveTo(88, -8);
    ctx.lineTo(105, -2);
    ctx.stroke();
  } else if (effect === "stars") {
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(255, 213, 79, 0.3)";
    ctx.strokeStyle = "#fff0a6";
    ctx.lineWidth = 6;
    for (const x of [-52, 52]) {
      drawStar(ctx, x, 0, 43);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.quadraticCurveTo(0, -12, 10, -2);
    ctx.stroke();
  } else if (effect === "cat") {
    ctx.scale(scale, scale);
    drawCat(ctx, 104, mapped.faceWidth / scale);
  } else if (effect === "bunny") {
    ctx.scale(scale, scale);
    drawBunny(ctx, 104);
  } else if (effect === "clown") {
    ctx.scale(scale, scale);
    drawClown(ctx, 104, mapped.faceWidth / scale);
  } else if (effect === "mustache") {
    ctx.scale(scale, scale);
    drawMustache(ctx);
  } else if (effect === "freckles") {
    ctx.scale(scale, scale);
    drawFreckles(ctx, mapped.faceWidth / scale);
  }
  ctx.restore();
}
